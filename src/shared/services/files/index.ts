import { Directory, File, Paths } from 'expo-file-system';

import { reportError } from '~/shared/services/crashReporting';
import { newUuid } from '~/shared/services/ids';

// Photos picked for a recipe or a collection wait here until they reach Supabase Storage
// (owner decision 07.12.2026, П2/П10). The picker leaves its file in a cache the system may clear
// while the device is offline; a copy in the app's documents folder survives that. The copy is
// deleted once the photo is on the server and nothing on the device points at it any more
// (`cleanUpPendingPhotos` in `services/sync/pendingPhotos.ts`). No other photo is kept as a file.

const FOLDER = 'pending-photos';

const folder = (): Directory => new Directory(Paths.document, FOLDER);

const extensionOf = (uri: string): string => {
  const match = /\.(jpe?g|png|webp|heic)(?:\?.*)?$/i.exec(uri);
  return match?.[1] ? `.${match[1].toLowerCase()}` : '.jpg';
};

const located = new Map<string, string | null>();

// Where a file this app kept is now, or `undefined` once it is gone. iOS moves the app's folders
// on every install, so an absolute path saved before an update points nowhere; a kept photo is
// found again by its name in today's folder. Each answer is remembered for the run: kept files
// get new names and are never written twice.
export const currentFileUri = (uri: string): string | undefined => {
  const known = located.get(uri);
  if (known !== undefined) return known ?? undefined;
  let found: string | null = null;
  try {
    const file = new File(uri);
    if (file.exists) {
      found = uri;
    } else {
      const name = uri.split('/').pop();
      const moved = name && uri.includes(`/${FOLDER}/`) ? new File(folder(), name) : null;
      if (moved?.exists) found = moved.uri;
    }
  } catch (error) {
    reportError(error, 'files.currentFileUri');
  }
  located.set(uri, found);
  return found ?? undefined;
};

// A lasting copy of a picked photo. Falls back to the picker's file when copying fails, so a pick
// never fails because of this.
export const keepPickedPhoto = async (uri: string): Promise<string> => {
  try {
    const target = folder();
    if (!target.exists) target.create({ intermediates: true, idempotent: true });
    const copy = new File(target, `${newUuid()}${extensionOf(uri)}`);
    await new File(uri).copy(copy);
    return copy.uri;
  } catch (error) {
    reportError(error, 'files.keepPickedPhoto');
    return uri;
  }
};

export interface PendingPhoto {
  uri: string;
  // Milliseconds since the epoch; 0 when the system does not say.
  modifiedAt: number;
}

export const listPendingPhotos = (): PendingPhoto[] => {
  try {
    const target = folder();
    if (!target.exists) return [];
    return target
      .list()
      .filter((entry): entry is File => entry instanceof File)
      .map(file => ({ uri: file.uri, modifiedAt: file.info().modificationTime ?? 0 }));
  } catch (error) {
    reportError(error, 'files.listPendingPhotos');
    return [];
  }
};

export const deletePendingPhoto = (uri: string): void => {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    reportError(error, 'files.deletePendingPhoto');
  }
};

// E1 «З PDF»: a picked file's contents as base64, for the `ai` function.
export const readFileBase64 = (uri: string): Promise<string> => new File(uri).base64();
