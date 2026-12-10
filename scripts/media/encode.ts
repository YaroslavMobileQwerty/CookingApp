import { encode as encodeBlurhash } from 'blurhash';
import sharp from 'sharp';

// Recipe photos as the app loads them (docs/02-architecture.md, «Фото рецептів»): the photo itself
// at most 1600 px on its long side, a 480 px copy for cards and lists next to it in `thumb/`, and
// a blurhash, a few dozen characters the card paints at once while the copy loads. Always JPEG:
// a photo of food gains nothing from PNG, and a transparent one is laid on white.

export const PHOTO_MAX_SIDE = 1600;
export const THUMB_MAX_SIDE = 480;
const PHOTO_QUALITY = 80;
const THUMB_QUALITY = 70;
const HASH_SIDE = 32;
const HASH_COMPONENTS_X = 4;
const HASH_COMPONENTS_Y = 3;
const WHITE = { r: 255, g: 255, b: 255 };

export interface EncodedPhoto {
  photo: Uint8Array;
  thumb: Uint8Array;
  blurhash: string;
}

const jpeg = (input: Uint8Array, side: number, quality: number): Promise<Buffer> =>
  sharp(input)
    // The camera's orientation tag is applied to the pixels, so it can be dropped with the rest.
    .rotate()
    .resize(side, side, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: WHITE })
    .jpeg({ quality, mozjpeg: true, progressive: true })
    .toBuffer();

const blurhashOf = async (input: Uint8Array): Promise<string> => {
  const { data, info } = await sharp(input)
    .rotate()
    .resize(HASH_SIDE, HASH_SIDE, { fit: 'inside' })
    .flatten({ background: WHITE })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return encodeBlurhash(
    new Uint8ClampedArray(data),
    info.width,
    info.height,
    HASH_COMPONENTS_X,
    HASH_COMPONENTS_Y,
  );
};

export const encodePhoto = async (input: Uint8Array): Promise<EncodedPhoto> => {
  const [photo, thumb, blurhash] = await Promise.all([
    jpeg(input, PHOTO_MAX_SIDE, PHOTO_QUALITY),
    jpeg(input, THUMB_MAX_SIDE, THUMB_QUALITY),
    blurhashOf(input),
  ]);
  return { photo: new Uint8Array(photo), thumb: new Uint8Array(thumb), blurhash };
};
