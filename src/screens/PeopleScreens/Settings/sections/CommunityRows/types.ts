import type { RecipeVisibilityDefault } from '~/shared/api/people';

export interface CommunityRowsProps {
  visibility: RecipeVisibilityDefault;
  onVisibilityChange: (value: RecipeVisibilityDefault) => void;
  onBlocked: () => void;
}
