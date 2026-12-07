import type { Recipe } from '~/domain/recipe/types';
import { useCommunitySettings } from '~/shared/api/queries/people';
import { useAuthStore } from '~/shared/store/auth';

// Who sees a new recipe at first (E1, E6): a guest's stay private; a signed-in author's follow
// I5 «Нові рецепти бачать», «усі» until the setting has loaded.
export const useNewRecipeVisibility = (): Recipe['visibility'] => {
  const isGuest = useAuthStore(state => state.user?.isAnonymous !== false);
  const settings = useCommunitySettings();
  if (isGuest) return 'private';
  return settings.data?.newRecipeVisibility ?? 'public';
};
