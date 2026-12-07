import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// Photos picked on this device that already reached Supabase Storage (plan 2.6, П10): the stored
// path → the file on the device. Sync sends the path instead of the file and uploads each file to
// a folder once (`services/sync/photos.ts`). Rows that come back keep the stored path, so the
// device copy can be deleted (owner decision 07.12.2026, `services/sync/pendingPhotos.ts`).

interface PersistedPhotoUploads {
  localByPath: Record<string, string>;
}

interface PhotoUploadsState extends PersistedPhotoUploads {
  remember: (path: string, localUri: string) => void;
  // The device file is gone (`services/sync/pendingPhotos.ts`).
  forget: (localUri: string) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedPhotoUploads =>
  fromVersion === VERSION &&
  persisted &&
  typeof persisted === 'object' &&
  'localByPath' in persisted
    ? (persisted as PersistedPhotoUploads)
    : { localByPath: {} };

export const usePhotoUploadsStore = create<PhotoUploadsState>()(
  persist(
    set => ({
      localByPath: {},
      remember: (path, localUri) =>
        set(state => ({ localByPath: { ...state.localByPath, [path]: localUri } })),
      forget: localUri =>
        set(state => ({
          localByPath: Object.fromEntries(
            Object.entries(state.localByPath).filter(([, uri]) => uri !== localUri),
          ),
        })),
    }),
    persistOptions<PhotoUploadsState, PersistedPhotoUploads>({
      name: 'photoUploads',
      version: VERSION,
      migrate,
      partialize: ({ localByPath }) => ({ localByPath }),
    }),
  ),
);
