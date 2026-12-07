import type { StepPhoto } from '~/domain/recipe/types';
import { recipeMediaUri } from '~/shared/services/recipeMedia';

// F2 · «Фото кроку»: the photo is on the device before cooking starts, so cooking never waits for
// it. It is loaded when the recipe is saved and checked again on F1 (`cacheRecipePhotos`); here it
// is only looked up. A step whose photo is not on the device shows the big process icon, as
// F-cooking.md asks when the file is missing.
export const localStepPhoto = (photo: StepPhoto | undefined): string | undefined =>
  recipeMediaUri(photo?.file);
