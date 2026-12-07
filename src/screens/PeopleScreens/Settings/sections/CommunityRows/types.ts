import type { RecipeVisibilityDefault } from '~/shared/api/people';

export interface CommunityRowsProps {
  // «Нові рецепти бачать» and «Заблоковані» belong to an account; a guest sees «Сповіщення» only.
  isMember: boolean;
  visibility: RecipeVisibilityDefault;
  onNotifications: () => void;
  onVisibilityChange: (value: RecipeVisibilityDefault) => void;
  onBlocked: () => void;
}
