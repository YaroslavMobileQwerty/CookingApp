import type { RecipeVisibilityDefault } from '~/shared/api/people';

export interface CommunityRowsProps {
  // «Нові рецепти бачать» shows only with the community; without the pair it is left out.
  visibility?: RecipeVisibilityDefault;
  onVisibilityChange?: (value: RecipeVisibilityDefault) => void;
  onBlocked: () => void;
}
