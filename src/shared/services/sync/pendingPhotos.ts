import { deletePendingPhoto, listPendingPhotos } from '~/shared/services/files';
import { storage } from '~/shared/services/storage';
import { flushDelayedWrites } from '~/shared/store/persist';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';

// The copies of picked photos (`services/files`) are kept only while something on the device
// still points at them: a recipe, a draft, a collection or a queued change that has not reached
// the server (owner decision 07.12.2026, П2/П10). Once the photo is on the server, the book comes
// back from it with the stored path, nothing points at the copy, and it goes.
//
// A copy nothing points at is deleted after a day, not at once: an editor that is still open may
// hold a photo it has not saved yet.

export const PENDING_PHOTO_GRACE_MS = 24 * 60 * 60 * 1000;

// The uploaded-file map names every copy by design; it is not a reason to keep one.
const IGNORED_KEYS = new Set(['store.photoUploads']);

const savedValues = (): string =>
  storage
    .getAllKeys()
    .filter(key => !IGNORED_KEYS.has(key))
    .map(key => storage.getString(key) ?? '')
    .join('\n');

// Called once at start-up. Never throws; it only frees space.
export const cleanUpPendingPhotos = (now: number = Date.now()): number => {
  const photos = listPendingPhotos();
  if (photos.length === 0) return 0;
  flushDelayedWrites();
  const saved = savedValues();
  let deleted = 0;
  for (const photo of photos) {
    if (saved.includes(photo.uri)) continue;
    if (now - photo.modifiedAt < PENDING_PHOTO_GRACE_MS) continue;
    deletePendingPhoto(photo.uri);
    usePhotoUploadsStore.getState().forget(photo.uri);
    deleted += 1;
  }
  return deleted;
};
