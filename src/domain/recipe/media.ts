import type { PhotoCredit, Recipe } from './types';

// The photos of a recipe: its cover and every step photo (data-offline.mdc: a saved recipe is kept
// whole on the device, cover and step photos included).

export const recipePhotoFiles = (recipe: Recipe): string[] => [
  ...new Set([
    ...(recipe.coverPhoto ? [recipe.coverPhoto] : []),
    ...recipe.steps.flatMap(step => (step.photo ? [step.photo.file] : [])),
  ]),
];

// The small copy of a stored photo, for cards and lists: `thumb/` next to the photo, always JPEG
// (`base/<id>/cover.png` → `base/<id>/thumb/cover.jpg`). Made by `scripts/media` for the base and
// by the device for its own uploads; a photo without one is shown whole.
export const thumbPath = (path: string): string => {
  const slash = path.lastIndexOf('/');
  const folder = path.slice(0, slash + 1);
  const name = path.slice(slash + 1).replace(/\.[a-z0-9]+$/i, '');
  return `${folder}thumb/${name}.jpg`;
};

export interface PhotoCreditLine {
  author?: string;
  license?: string;
}

// D1 · «Джерело»: who made the photos and on what terms, once per author and licence, cover first.
// A photo with neither is the recipe author's own and needs no line.
export const photoCredits = (recipe: Recipe): PhotoCreditLine[] => {
  const credits: PhotoCredit[] = [
    ...(recipe.coverPhoto && recipe.coverCredit ? [recipe.coverCredit] : []),
    ...recipe.steps.flatMap(step => (step.photo ? [step.photo] : [])),
  ];
  const seen = new Set<string>();
  return credits.flatMap(({ author, license }) => {
    if (!author && !license) return [];
    const key = `${author ?? ''}\u0000${license ?? ''}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ ...(author ? { author } : {}), ...(license ? { license } : {}) }];
  });
};
