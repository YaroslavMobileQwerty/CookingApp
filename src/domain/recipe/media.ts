import type { PhotoCredit, Recipe } from './types';

// The photos of a recipe: its cover and every step photo (data-offline.mdc: a saved recipe is kept
// whole on the device, cover and step photos included).

export const recipePhotoFiles = (recipe: Recipe): string[] => [
  ...new Set([
    ...(recipe.coverPhoto ? [recipe.coverPhoto] : []),
    ...recipe.steps.flatMap(step => (step.photo ? [step.photo.file] : [])),
  ]),
];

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
