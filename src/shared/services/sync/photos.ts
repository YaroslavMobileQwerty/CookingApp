import type { FieldValues } from '~/domain/sync/merge';
import type { QueuedChange } from '~/shared/store/syncQueue';

import { SyncFailure } from '~/shared/api/syncBackend';
import { PARTS_FIELD } from './engine';

// Photos picked on the device reach the server as files in `recipe-media` (plan 2.6, П10;
// docs/02-architecture.md, «Зберігання в Supabase»). A recipe's cover and step photos go to
// `<userId>/<recipeId>/…`, where the storage policy shows them to whoever may read the recipe
// (a public approved recipe: everyone); a collection cover goes to
// `<userId>/collections/<collectionId>/…` and a cooked photo of the history (H3, F7) to
// `<userId>/history/…`, which only the owner reads. The queue keeps the device file; what is sent
// carries the stored path.

// A file on the device, as the photo picker and the file system name it. Anything else is
// already a stored path (`<userId>/…`, `base/…`).
const DEVICE_PREFIXES = ['file://', 'content://', 'ph://', 'assets-library://', '/'];

export const isDeviceFile = (file: unknown): file is string =>
  typeof file === 'string' && DEVICE_PREFIXES.some(prefix => file.startsWith(prefix));

const extensionOf = (uri: string): string => {
  const match = /\.(jpe?g|png|webp)(?:\?.*)?$/i.exec(uri);
  const extension = match?.[1]?.toLowerCase();
  return extension === 'png' || extension === 'webp' ? extension : 'jpg';
};

export interface PhotoContext {
  userId: string;
  upload: (localUri: string, path: string) => Promise<void>;
  // The stored path of a device file already uploaded into `folder`.
  uploaded: (folder: string, localUri: string) => string | undefined;
  remember: (path: string, localUri: string) => void;
  newName: () => string;
  // A photo that could not be uploaded for good (the file is gone, storage refused it): the row
  // goes without it and the device keeps its copy.
  onDropped: (change: QueuedChange, failure: SyncFailure) => void;
}

const DROPPED = Symbol('dropped');

// The stored path for one device file, uploading it when this folder does not have it yet.
const storeFile = async (
  localUri: string,
  folder: string,
  change: QueuedChange,
  context: PhotoContext,
): Promise<string | typeof DROPPED> => {
  const known = context.uploaded(folder, localUri);
  if (known) return known;
  const path = `${folder}/${context.newName()}.${extensionOf(localUri)}`;
  try {
    await context.upload(localUri, path);
  } catch (error) {
    const failure =
      error instanceof SyncFailure ? error : new SyncFailure('network', String(error));
    if (failure.kind === 'network') throw failure;
    context.onDropped(change, failure);
    return DROPPED;
  }
  context.remember(path, localUri);
  return path;
};

type Photo = { file: string } & Record<string, unknown>;

const isPhoto = (value: unknown): value is Photo =>
  !!value && typeof value === 'object' && typeof (value as Photo).file === 'string';

// A `{ file, … }` field: the file replaced by its stored path, or the field left out.
const storeField = async (
  values: FieldValues,
  field: string,
  folder: string,
  change: QueuedChange,
  context: PhotoContext,
): Promise<boolean> => {
  const photo = values[field];
  if (!isPhoto(photo) || !isDeviceFile(photo.file)) return true;
  const path = await storeFile(photo.file, folder, change, context);
  if (path === DROPPED) return false;
  values[field] = { ...photo, file: path };
  return true;
};

const withoutField = (change: QueuedChange, field: string): QueuedChange => {
  const { [field]: _value, ...values } = change.values;
  const { [field]: _clock, ...clock } = change.clock;
  return { ...change, values, clock };
};

const storeRecipePhotos = async (
  change: QueuedChange,
  context: PhotoContext,
): Promise<QueuedChange> => {
  const recipeId = change.key.id;
  if (!recipeId) return change;
  const folder = `${context.userId}/${recipeId}`;
  const values: FieldValues = { ...change.values };
  const parts = values[PARTS_FIELD] as { steps?: unknown } | undefined;
  if (parts && Array.isArray(parts.steps)) {
    const steps: unknown[] = [];
    for (const step of parts.steps) {
      const row = step && typeof step === 'object' ? { ...(step as FieldValues) } : step;
      if (row && typeof row === 'object') {
        const kept = await storeField(row as FieldValues, 'photo', folder, change, context);
        if (!kept) (row as FieldValues).photo = null;
      }
      steps.push(row);
    }
    values[PARTS_FIELD] = { ...parts, steps };
  }
  const coverKept = await storeField(values, 'cover_photo', folder, change, context);
  const next = { ...change, values };
  return coverKept ? next : withoutField(next, 'cover_photo');
};

const storeCollectionCover = async (
  change: QueuedChange,
  context: PhotoContext,
): Promise<QueuedChange> => {
  const collectionId = change.key.id;
  if (!collectionId) return change;
  const values: FieldValues = { ...change.values };
  const folder = `${context.userId}/collections/${collectionId}`;
  const kept = await storeField(values, 'cover', folder, change, context);
  const next = { ...change, values };
  return kept ? next : withoutField(next, 'cover');
};

// The photos of all entries share one folder: an entry id (`<sessionId>:<recipeId>`) is kept out
// of storage paths.
const storeHistoryPhoto = async (
  change: QueuedChange,
  context: PhotoContext,
): Promise<QueuedChange> => {
  const values: FieldValues = { ...change.values };
  const kept = await storeField(values, 'photo', `${context.userId}/history`, change, context);
  const next = { ...change, values };
  return kept ? next : withoutField(next, 'photo');
};

// The change as the server should get it. A network failure is thrown, so the queue stops and
// tries again later.
export const withStoredPhotos = (
  change: QueuedChange,
  context: PhotoContext,
): Promise<QueuedChange> => {
  if (change.table === 'recipes') return storeRecipePhotos(change, context);
  if (change.table === 'collections') return storeCollectionCover(change, context);
  if (change.table === 'cooking_history') return storeHistoryPhoto(change, context);
  return Promise.resolve(change);
};

// For `PhotoContext.uploaded`: a path in `folder` whose device file is `localUri`.
export const findUploaded = (
  localByPath: Readonly<Record<string, string>>,
  folder: string,
  localUri: string,
): string | undefined =>
  Object.keys(localByPath).find(
    path => localByPath[path] === localUri && path.startsWith(`${folder}/`),
  );
