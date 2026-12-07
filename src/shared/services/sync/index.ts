import { AppState } from 'react-native';

import { getSupabase } from '~/shared/api/client';
import { requestModeration } from '~/shared/api/moderation';
import { reportError } from '~/shared/services/crashReporting';
import { newUuid } from '~/shared/services/ids';
import { getIsOnline, subscribeNetwork } from '~/shared/services/network';
import { storage } from '~/shared/services/storage';
import { useAuthStore } from '~/shared/store/auth';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { type QueuedChange, type SyncTable, useSyncQueueStore } from '~/shared/store/syncQueue';

import {
  createSupabaseBackend,
  type PartsById,
  type PullScope,
  type RemoteRow,
  type SyncBackend,
} from '~/shared/api/syncBackend';
import { pullTable, pushQueue } from './engine';
import { findUploaded, withStoredPhotos } from './photos';

// Runs the queue when it can: the build has a Supabase project, the device has an account and the
// network. Retries when the network returns and when the app comes to the foreground. After the
// queue, the receivers (`startSync`) take in what other devices wrote. Cooking never waits for
// any of this.

export { mergeRemote, PARTS_FIELD } from './engine';
export { devicePhoto, isDeviceFile } from './photos';
export type { PartsById, RemoteRow } from '~/shared/api/syncBackend';

// Takes in rows other devices wrote (`pullChanges`). Runs after the queue was sent.
export type Receiver = () => Promise<unknown>;

let running: Promise<void> | null = null;
let receivers: readonly Receiver[] = [];
// A run that should also receive was asked for while another run was going.
let isReceiveWanted = false;

// Each written or changed public recipe goes back to `pending` on the server; the check makes it
// visible to others. A failed request is reported and waits for the recipe's next change.
const requestChecks = async (recipeIds: ReadonlySet<string>): Promise<void> => {
  const own = useOwnRecipesStore.getState().byId;
  const publicIds = [...recipeIds].filter(id => own[id]?.visibility === 'public');
  await Promise.all(
    publicIds.map(id =>
      requestModeration(id).catch(error => reportError(error, 'sync.moderation')),
    ),
  );
};

const canSync = () =>
  getSupabase() !== null && getIsOnline() && useAuthStore.getState().status === 'ready';

const currentUserId = (): string | null => useAuthStore.getState().user?.id ?? null;

// Device photos of a queued change become files in Storage before it is sent (П10).
const prepareFor = (backend: SyncBackend, userId: string) => (change: QueuedChange) =>
  withStoredPhotos(change, {
    userId,
    upload: backend.uploadPhoto,
    uploaded: (folder, localUri) =>
      findUploaded(usePhotoUploadsStore.getState().localByPath, folder, localUri),
    remember: (path, localUri) => usePhotoUploadsStore.getState().remember(path, localUri),
    newName: newUuid,
    onDropped: (dropped, failure) =>
      reportError(failure, `sync.photo ${dropped.table} ${failure.code ?? ''}`),
  });

const receiveAll = async (): Promise<void> => {
  for (const receive of receivers) {
    await receive().catch(error => reportError(error, 'sync.receive'));
  }
};

// `receive`: also take in what other devices wrote (app start, network back, foreground, a new
// account). A change made on this device only sends the queue.
export const syncNow = ({ receive = false }: { receive?: boolean } = {}): Promise<void> => {
  if (receive) isReceiveWanted = true;
  if (running) {
    return running.then(() => (isReceiveWanted ? syncNow() : undefined));
  }
  const supabase = getSupabase();
  const userId = currentUserId();
  if (!supabase || !userId || !canSync()) return Promise.resolve();
  const shouldReceive = isReceiveWanted;
  isReceiveWanted = false;
  const backend = createSupabaseBackend(supabase);
  // Public recipes that reached the server in this run, for the AI check (plan 4.1).
  const sentRecipes = new Set<string>();
  running = pushQueue(
    {
      entries: () => useSyncQueueStore.getState().entries,
      remove: id => useSyncQueueStore.getState().remove(id),
      markAttempt: id => useSyncQueueStore.getState().markAttempt(id),
    },
    backend,
    (change, failure) =>
      reportError(failure, `sync.rejected ${change.table} ${failure.code ?? ''}`),
    change => {
      const id = change.table === 'recipes' ? change.key.id : undefined;
      if (id) sentRecipes.add(id);
    },
    prepareFor(backend, userId),
  )
    .then(() => requestChecks(sentRecipes))
    .then(() => (shouldReceive ? receiveAll() : undefined))
    .catch(error => reportError(error, 'sync.push'))
    .finally(() => {
      running = null;
    });
  return running;
};

// One cursor per account and table: another account on this device (a sign-in that switched to
// an existing account, a sign-out) starts from the beginning.
const cursorKey = (userId: string, table: SyncTable) => `sync.cursor.${userId}.${table}`;

// Beyond row level security: my own recipes, and the notebook snapshots of my own recipes.
const scopeOf = (table: SyncTable, userId: string): PullScope | undefined => {
  if (table === 'recipes') return { eq: { author_id: userId } };
  if (table === 'recipe_snapshots')
    return { embed: 'recipes', eq: { 'recipes.author_id': userId } };
  return undefined;
};

// Rows other devices wrote, for the store that owns `table` to merge (with `mergeRemote`).
export const pullChanges = async (
  table: SyncTable,
  onRows: (rows: RemoteRow[]) => unknown,
): Promise<number> => {
  const supabase = getSupabase();
  const userId = currentUserId();
  if (!supabase || !userId || !canSync()) return 0;
  return pullTable(
    table,
    createSupabaseBackend(supabase),
    {
      get: () => storage.getString(cursorKey(userId, table)) ?? null,
      set: value => storage.set(cursorKey(userId, table), value),
    },
    onRows,
    scopeOf(table, userId),
  );
};

// The tracks, ingredients and steps of recipes that arrived from another device.
export const readRecipeParts = async (recipeIds: readonly string[]): Promise<PartsById> => {
  const supabase = getSupabase();
  if (!supabase || recipeIds.length === 0) return {};
  return createSupabaseBackend(supabase).readParts(recipeIds);
};

// Called once from the root layout with the receivers of the book. Returns the unsubscribe for
// tests.
export const startSync = (withReceivers: readonly Receiver[] = []): (() => void) => {
  receivers = withReceivers;
  const stopNetwork = subscribeNetwork(isOnline => {
    if (isOnline) void syncNow({ receive: true });
  });
  const appState = AppState.addEventListener('change', state => {
    if (state === 'active') void syncNow({ receive: true });
  });
  const stopAuth = useAuthStore.subscribe((state, previous) => {
    const isNewAccount =
      state.status === 'ready' &&
      (previous.status !== 'ready' || state.user?.id !== previous.user?.id);
    if (isNewAccount) void syncNow({ receive: true });
  });
  const stopQueue = useSyncQueueStore.subscribe((state, previous) => {
    if (state.entries.length > previous.entries.length) void syncNow();
  });
  void syncNow({ receive: true });
  return () => {
    receivers = [];
    stopNetwork();
    appState.remove();
    stopAuth();
    stopQueue();
  };
};
