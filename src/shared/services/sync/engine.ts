import {
  type FieldClock,
  type FieldValues,
  type MergeRules,
  mergeChanges,
} from '~/domain/sync/merge';
import type { QueuedChange, SyncTable } from '~/shared/store/syncQueue';

import {
  type PullScope,
  type RecipeParts,
  type RemoteRow,
  SyncFailure,
  type SyncBackend,
} from '~/shared/api/syncBackend';

// Sending the queue and receiving other devices' rows (docs/02-architecture.md, «Синхронізація
// «спершу на пристрої»»).

// The tracks, ingredients and steps of a recipe travel as this one field.
export const PARTS_FIELD = 'parts';

export const KEY_COLUMNS: Record<SyncTable, readonly string[]> = {
  recipes: ['id'],
  // The owner is filled in by the server (`auth.uid()`), and RLS shows only my rows.
  saved_recipes: ['recipe_id'],
  notes: ['id'],
  collections: ['id'],
  collection_recipes: ['collection_id', 'recipe_id'],
  recipe_snapshots: ['recipe_id'],
  shopping_items: ['id'],
  // Owned like `saved_recipes`: the server fills in `user_id`, the key is the entry id.
  cooking_history: ['id'],
};

// A shopping item checked on either device stays checked (.cursor/rules/data-offline.mdc).
const RULES: Partial<Record<SyncTable, MergeRules>> = {
  shopping_items: { sticky: ['checked'] },
};

// Someone else wrote the row between our read and our write this many times in a row: leave the
// entry for the next run.
const MAX_CONFLICT_RETRIES = 3;

export type PushOutcome = 'sent' | 'retry-later';

const pick = (values: FieldValues, fields: string[]): FieldValues =>
  Object.fromEntries(fields.map(field => [field, values[field]]));

// The clock written with the row's own columns. While new parts are not stored yet, the row keeps
// the old parts clock, so a failed parts write is tried again instead of being taken as done.
const clockWithoutParts = (clock: FieldClock, remote: RemoteRow | null): FieldClock => {
  const { [PARTS_FIELD]: _parts, ...rest } = clock;
  const remoteParts = remote?.clock[PARTS_FIELD];
  return remoteParts === undefined ? rest : { ...rest, [PARTS_FIELD]: remoteParts };
};

const isRecipeParts = (value: unknown): value is RecipeParts =>
  !!value &&
  typeof value === 'object' &&
  Array.isArray((value as RecipeParts).tracks) &&
  Array.isArray((value as RecipeParts).ingredients) &&
  Array.isArray((value as RecipeParts).steps);

// One queued change to the server: read the row, merge per field, write what won.
export const pushChange = async (
  change: QueuedChange,
  backend: SyncBackend,
): Promise<PushOutcome> => {
  const { table, key } = change;
  for (let attempt = 0; attempt < MAX_CONFLICT_RETRIES; attempt += 1) {
    const remote = await backend.read(table, key);
    const merged = mergeChanges(change, remote, RULES[table]);
    const rowFields = merged.localWins.filter(field => field !== PARTS_FIELD);
    const partsWin = merged.localWins.includes(PARTS_FIELD);
    if (rowFields.length === 0 && !partsWin) return 'sent';

    const rowClock = partsWin ? clockWithoutParts(merged.clock, remote) : merged.clock;
    let written: { status: 'ok'; updatedAt: string } | { status: 'conflict' } | null = null;
    if (!remote) {
      written = await backend.insert(table, key, pick(merged.values, rowFields), rowClock);
    } else if (rowFields.length > 0) {
      written = await backend.update(
        table,
        key,
        pick(merged.values, rowFields),
        rowClock,
        remote.updatedAt,
      );
    }
    if (written?.status === 'conflict') continue;
    if (!partsWin) return 'sent';

    const parts = change.values[PARTS_FIELD];
    const recipeId = key.id;
    if (table !== 'recipes' || !recipeId || !isRecipeParts(parts)) {
      throw new SyncFailure('rejected', `Malformed recipe parts for ${change.id}`);
    }
    await backend.replaceParts(recipeId, parts);
    // Writing the parts touches the row too (`replace_recipe_parts` sends it back to moderation),
    // so the time the row was written above is already stale: read it again before the clock.
    const afterParts = await backend.read(table, key);
    if (!afterParts) return 'retry-later';
    const clocked = await backend.update(table, key, {}, merged.clock, afterParts.updatedAt);
    if (clocked.status === 'ok') return 'sent';
  }
  return 'retry-later';
};

export interface QueueAccess {
  entries: () => QueuedChange[];
  remove: (id: string) => void;
  markAttempt: (id: string) => void;
}

export interface PushSummary {
  sent: number;
  rejected: number;
  // The network went away: the rest waits for the next run.
  stoppedOffline: boolean;
}

// The whole queue, oldest first. A rejected change leaves the queue (and is reported), so one bad
// row never blocks the rest. `prepare` turns a change into what is sent (photos on the device
// become stored files, `photos.ts`); the queue itself keeps the change as the device made it.
export const pushQueue = async (
  queue: QueueAccess,
  backend: SyncBackend,
  onRejected: (change: QueuedChange, failure: SyncFailure) => void,
  onSent?: (change: QueuedChange) => void,
  prepare: (change: QueuedChange) => Promise<QueuedChange> = async change => change,
): Promise<PushSummary> => {
  const summary: PushSummary = { sent: 0, rejected: 0, stoppedOffline: false };
  for (const change of queue.entries()) {
    try {
      const outcome = await pushChange(await prepare(change), backend);
      if (outcome === 'sent') {
        queue.remove(change.id);
        summary.sent += 1;
        onSent?.(change);
      } else {
        queue.markAttempt(change.id);
      }
    } catch (error) {
      const failure =
        error instanceof SyncFailure ? error : new SyncFailure('network', String(error));
      if (failure.kind === 'network') {
        queue.markAttempt(change.id);
        summary.stoppedOffline = true;
        return summary;
      }
      queue.remove(change.id);
      summary.rejected += 1;
      onRejected(change, failure);
    }
  }
  return summary;
};

const PULL_PAGE = 200;

// Rows other devices wrote since the cursor, page by page. `onRows` merges them into the local
// state (with `mergeRemote`) and the cursor moves only after it returns.
export const pullTable = async (
  table: SyncTable,
  backend: SyncBackend,
  cursor: { get: () => string | null; set: (value: string) => void },
  onRows: (rows: RemoteRow[]) => unknown,
  scope?: PullScope,
): Promise<number> => {
  let total = 0;
  for (;;) {
    const rows = await backend.pull(table, KEY_COLUMNS[table], cursor.get(), PULL_PAGE, scope);
    if (rows.length === 0) return total;
    await onRows(rows);
    total += rows.length;
    const last = rows[rows.length - 1];
    if (last) cursor.set(last.updatedAt);
    if (rows.length < PULL_PAGE) return total;
  }
};

// A row from the server as the device should keep it: a field still waiting in the queue with a
// newer clock stays local.
export const mergeRemote = (remote: RemoteRow, pending: QueuedChange | undefined): FieldValues =>
  pending
    ? mergeChanges(pending, { values: remote.values, clock: remote.clock }, RULES[pending.table])
        .values
    : remote.values;
