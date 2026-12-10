import type { ProcessGroup } from '~/domain/cooking/process';

export type ProfileTab = 'recipes' | 'photos';

export interface ProfileRecipeItem {
  id: string;
  title: string;
  // «35 хв».
  meta: string;
  parallel?: string;
  process: ProcessGroup;
  coverPhoto?: string;
  coverBlurhash?: string;
}

// I1 / I2 «Фото»: a cooked-dish photo the person showed (plan 4.4).
export interface ProfilePhotoItem {
  id: string;
  recipeId: string;
  path: string;
  // What a screen reader says for it.
  label: string;
}

export interface ProfileRecipesProps {
  tab: ProfileTab;
  // «Рецепти», «Фото».
  tabLabels: Record<ProfileTab, string>;
  onTabChange: (tab: ProfileTab) => void;
  recipes: readonly ProfileRecipeItem[];
  // What an empty tab says.
  emptyText: string;
  isLoading?: boolean;
  onRecipePress: (id: string, position: number) => void;
  photos?: readonly ProfilePhotoItem[];
  isPhotosLoading?: boolean;
  onPhotoPress?: (photo: ProfilePhotoItem) => void;
  testID?: string;
}
