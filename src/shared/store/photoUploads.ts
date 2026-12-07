import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// Photos picked on this device that already reached Supabase Storage (plan 2.6, П10): the stored
// path → the file on the device. Sync sends the path instead of the file, uploads each file to a
// folder once, and turns the path back into the file when the row returns from the server, so the
// device keeps showing its own copy without the network (`services/sync/photos.ts`).

interface PersistedPhotoUploads {
  localByPath: Record<string, string>;
}

interface PhotoUploadsState extends PersistedPhotoUploads {
  remember: (path: string, localUri: string) => void;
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
    }),
    persistOptions<PhotoUploadsState, PersistedPhotoUploads>({
      name: 'photoUploads',
      version: VERSION,
      migrate,
      partialize: ({ localByPath }) => ({ localByPath }),
    }),
  ),
);
