import { create } from 'zustand';

// Where E1 · «Як додати» was opened from: the `source` of `recipe_create_opened`.
export type RecipeCreateSource = 'home' | 'book';

interface RecipeCreateState {
  source: RecipeCreateSource | null;
  open: (source: RecipeCreateSource) => void;
  close: () => void;
}

// The one E1 sheet of the app (`sheet_recipe_create`), opened from Home and the book. Rendered
// by `RootSheets`. Not persisted.
export const useRecipeCreateStore = create<RecipeCreateState>()(set => ({
  source: null,
  open: source => set({ source }),
  close: () => set({ source: null }),
}));
