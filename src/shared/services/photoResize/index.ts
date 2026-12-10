import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { reportError } from '~/shared/services/crashReporting';

// A photo picked on the device, made ready for storage the way `scripts/media/encode.ts` makes the
// base (docs/02-architecture.md, «Фото рецептів»): at most 1600 px on its long side, and a 480 px
// copy for cards and lists. Both JPEG files in the cache.

const PHOTO_MAX_SIDE = 1600;
const THUMB_MAX_SIDE = 480;
const PHOTO_QUALITY = 0.8;
const THUMB_QUALITY = 0.7;

export interface ResizedPhoto {
  photo: string;
  thumb: string;
}

const shrink = async (uri: string, side: number, quality: number): Promise<string> => {
  const context = ImageManipulator.manipulate(uri);
  const loaded = await context.renderAsync();
  const isWide = loaded.width >= loaded.height;
  const image =
    Math.max(loaded.width, loaded.height) > side
      ? await context.resize(isWide ? { width: side } : { height: side }).renderAsync()
      : loaded;
  const saved = await image.saveAsync({ compress: quality, format: SaveFormat.JPEG });
  return saved.uri;
};

// Null when the file cannot be read as an image: the caller uploads it as it is.
export const resizeForUpload = async (localUri: string): Promise<ResizedPhoto | null> => {
  try {
    const [photo, thumb] = await Promise.all([
      shrink(localUri, PHOTO_MAX_SIDE, PHOTO_QUALITY),
      shrink(localUri, THUMB_MAX_SIDE, THUMB_QUALITY),
    ]);
    return { photo, thumb };
  } catch (error) {
    reportError(error, 'photoResize');
    return null;
  }
};
