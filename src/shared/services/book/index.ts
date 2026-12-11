import { addRecipes, insertRecipe, removeRecipe } from '~/domain/book/list';
import { settleDoubts } from '~/domain/ai/parallelize';
import type { Collection, CollectionCover } from '~/domain/book/types';
import type { NotebookNote } from '~/domain/notebook/types';
import type { UncertainMark } from '~/domain/ai/parallelize';
import {
  type DraftMethod,
  draftToRecipe,
  emptyDraft,
  type RecipeDraft,
  recipeToDraft,
} from '~/domain/recipe/draft';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { recipeToRows } from '~/shared/api/recipeRows';
import { newUuid } from '~/shared/services/ids';
import { PARTS_FIELD } from '~/shared/services/sync';
import { useCollectionsStore } from '~/shared/store/collections';
import { useDraftsStore } from '~/shared/store/drafts';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSyncQueueStore } from '~/shared/store/syncQueue';

// The user's book on the device (plan 2.4, 2.6). Saving a recipe keeps it whole on the device at
// once and queues it for the server; the sync engine sends it when there is an account and the
// network (docs/02-architecture.md, «Синхронізація «спершу на пристрої»»).

export { receiveBook } from './receive';

const iso = (time: number) => new Date(time).toISOString();
const enqueue: ReturnType<typeof useSyncQueueStore.getState>['enqueue'] = (...args) =>
  useSyncQueueStore.getState().enqueue(...args);

export const saveOwnRecipe = (recipe: Recipe, now: number): void => {
  useOwnRecipesStore.getState().save(recipe, now);
  const rows = recipeToRows(recipe);
  const { id: _id, ...values } = rows.recipe;
  enqueue(
    'recipes',
    { id: recipe.id },
    {
      ...values,
      [PARTS_FIELD]: { tracks: rows.tracks, ingredients: rows.ingredients, steps: rows.steps },
    },
    now,
  );
};

// E4 «Опублікувати» / «Зберегти»: the draft becomes a recipe in the book and stops being a draft.
export const publishDraft = (draft: RecipeDraft, authorId: string, now: number): Recipe => {
  const recipe = draftToRecipe(draft, authorId);
  saveOwnRecipe(recipe, now);
  useDraftsStore.getState().remove(draft.id);
  return recipe;
};

// E1 «Написати самому»: an empty draft on the device, with the author's default visibility
// (`useNewRecipeVisibility`: a guest's recipes stay private, a signed-in author's follow I5 «Нові
// рецепти бачать»).
export const startDraft = (input: {
  method: DraftMethod;
  visibility: Recipe['visibility'];
  locale: RecipeLocale;
  now: number;
}): RecipeDraft => {
  const draft = emptyDraft({
    id: newUuid(),
    method: input.method,
    now: input.now,
    visibility: input.visibility,
    locale: input.locale,
  });
  useDraftsStore.getState().save(draft);
  return draft;
};

// E6 «Згенерувати» succeeded: the recipe becomes a draft for E7 with the values the model was
// unsure of. It gets a device id and the author's default visibility, as «Написати самому» does.
export const startGeneratedDraft = (input: {
  recipe: Recipe;
  marks: UncertainMark[];
  visibility: Recipe['visibility'];
  now: number;
}): RecipeDraft => {
  const { recipe, uncertain } = settleDoubts({
    recipe: input.recipe,
    uncertain: input.marks,
  });
  const draft: RecipeDraft = {
    ...recipeToDraft(
      { ...recipe, id: newUuid(), visibility: input.visibility },
      { method: 'ai', now: input.now },
    ),
    review: { source: 'ai', marks: uncertain, confirmed: [], changed: 0 },
  };
  useDraftsStore.getState().save(draft);
  return draft;
};

// E1 «З PDF»: the recipe read from the file, checked on E7 as an imported one (no «Згенерувати
// ще раз»).
export const startPdfDraft = (input: {
  recipe: Recipe;
  marks: UncertainMark[];
  visibility: Recipe['visibility'];
  now: number;
}): RecipeDraft => {
  const { recipe, uncertain } = settleDoubts({
    recipe: input.recipe,
    uncertain: input.marks,
  });
  const draft: RecipeDraft = {
    ...recipeToDraft(
      { ...recipe, id: newUuid(), visibility: input.visibility },
      { method: 'pdf', now: input.now },
    ),
    review: { source: 'import', marks: uncertain, confirmed: [], changed: 0 },
  };
  useDraftsStore.getState().save(draft);
  return draft;
};

// «Видалити чернетку» after its confirmation (E2–E4 «×»).
export const discardDraft = (id: string): void => {
  useDraftsStore.getState().remove(id);
};

// Saved recipes ----------------------------------------------------------------------------------

// D1 «Закладка», H1 «Прибрати з книги».
export const saveRecipe = (recipeId: string, now: number): void => {
  useSavedRecipesStore.getState().save(recipeId, now);
  enqueue('saved_recipes', { recipe_id: recipeId }, { saved_at: iso(now), deleted_at: null }, now);
};

export const unsaveRecipe = (recipeId: string, now: number): void => {
  useSavedRecipesStore.getState().remove(recipeId);
  enqueue('saved_recipes', { recipe_id: recipeId }, { deleted_at: iso(now) }, now);
};

// My recipes -------------------------------------------------------------------------------------

// D1 «Зробити приватним / публічним».
export const setRecipeVisibility = (
  recipeId: string,
  visibility: Recipe['visibility'],
  now: number,
): void => {
  const recipe = useOwnRecipesStore.getState().byId[recipeId];
  if (!recipe) return;
  useOwnRecipesStore.getState().save({ ...recipe, visibility }, now);
  enqueue('recipes', { id: recipeId }, { visibility }, now);
};

// D1 «Видалити», H1 «Видалити» after the confirmation: the recipe leaves the book, its collections,
// B1 «Продовжити», an unfinished edit of it in «Чернетки» and, for a rewritten one, its original
// and notes. Other people's copies of it stay.
export const deleteOwnRecipe = (recipeId: string, now: number): void => {
  if (!useOwnRecipesStore.getState().byId[recipeId]) return;
  useOwnRecipesStore.getState().remove(recipeId);
  useDraftsStore.getState().remove(recipeId);
  useRecentRecipesStore.getState().remove(recipeId);
  enqueue('recipes', { id: recipeId }, { deleted_at: iso(now) }, now);
  const entry = useNotebookStore.getState().byRecipe[recipeId];
  if (entry) {
    useNotebookStore.getState().remove(recipeId);
    enqueue('recipe_snapshots', { recipe_id: recipeId }, { deleted_at: iso(now) }, now);
    entry.notes.forEach(note => enqueue('notes', { id: note.id }, { deleted_at: iso(now) }, now));
  }
  removeFromEveryCollection(recipeId, now);
};

// E8 «Зберегти в мою книгу»: the original and the notes of a rewritten recipe, after its copy.
// Notes that are gone since the last save are deleted on the server too.
export const saveNotebookExtras = (
  copyId: string,
  snapshot: Recipe,
  notes: readonly NotebookNote[],
  previousNotes: readonly NotebookNote[],
  now: number,
): void => {
  enqueue('recipe_snapshots', { recipe_id: copyId }, { original: snapshot, deleted_at: null }, now);
  notes.forEach(note =>
    enqueue(
      'notes',
      { id: note.id },
      {
        recipe_id: copyId,
        target_kind: note.target.kind,
        target_id: note.target.id ?? null,
        text: note.text,
        created_at: iso(note.createdAt),
        deleted_at: null,
      },
      now,
    ),
  );
  const kept = new Set(notes.map(note => note.id));
  previousNotes
    .filter(note => !kept.has(note.id))
    .forEach(note => enqueue('notes', { id: note.id }, { deleted_at: iso(now) }, now));
};

// Collections ------------------------------------------------------------------------------------

const coverValue = (cover: CollectionCover | undefined) => {
  if (!cover) return null;
  return cover.kind === 'recipe' ? { recipeId: cover.recipeId } : { file: cover.uri };
};

const putCollection = (collection: Collection) => useCollectionsStore.getState().put(collection);

const queueMembership = (collection: Collection, now: number) =>
  collection.recipeIds.forEach((recipeId, position) =>
    enqueue(
      'collection_recipes',
      { collection_id: collection.id, recipe_id: recipeId },
      { position, deleted_at: null },
      now,
    ),
  );

const queueRemoval = (collectionId: string, recipeId: string, now: number) =>
  enqueue(
    'collection_recipes',
    { collection_id: collectionId, recipe_id: recipeId },
    { deleted_at: iso(now) },
    now,
  );

// H1 «+ Колекція», D1 «Нова колекція». Optionally with the first recipe in it.
export const createCollection = (name: string, now: number, recipeId?: string): Collection => {
  const collection: Collection = {
    id: newUuid(),
    name: name.trim(),
    recipeIds: recipeId ? [recipeId] : [],
    createdAt: now,
  };
  putCollection(collection);
  enqueue(
    'collections',
    { id: collection.id },
    { name: collection.name, created_at: iso(now), cover: null, deleted_at: null },
    now,
  );
  queueMembership(collection, now);
  return collection;
};

const collection = (id: string): Collection | undefined => useCollectionsStore.getState().byId[id];

// D1 «До колекції», H2 «Додати N».
export const addToCollection = (
  collectionId: string,
  recipeIds: readonly string[],
  now: number,
) => {
  const current = collection(collectionId);
  if (!current) return;
  const next = addRecipes(current, recipeIds);
  putCollection(next);
  queueMembership(next, now);
};

// H2 «Свайп ліворуч». Returns where the recipe was, for «Скасувати».
export const removeFromCollection = (
  collectionId: string,
  recipeId: string,
  now: number,
): number => {
  const current = collection(collectionId);
  if (!current) return -1;
  const index = current.recipeIds.indexOf(recipeId);
  if (index < 0) return -1;
  const next = removeRecipe(current, recipeId);
  putCollection(next);
  queueRemoval(collectionId, recipeId, now);
  if (current.cover !== next.cover) {
    enqueue('collections', { id: collectionId }, { cover: null }, now);
  }
  queueMembership(next, now);
  return index;
};

export const restoreToCollection = (
  collectionId: string,
  recipeId: string,
  index: number,
  now: number,
) => {
  const current = collection(collectionId);
  if (!current) return;
  const next = insertRecipe(current, recipeId, index);
  putCollection(next);
  queueMembership(next, now);
};

const removeFromEveryCollection = (recipeId: string, now: number) =>
  Object.values(useCollectionsStore.getState().byId)
    .filter(item => item.recipeIds.includes(recipeId))
    .forEach(item => removeFromCollection(item.id, recipeId, now));

// H2 «Перейменувати».
export const renameCollection = (collectionId: string, name: string, now: number) => {
  const current = collection(collectionId);
  if (!current) return;
  putCollection({ ...current, name: name.trim() });
  enqueue('collections', { id: collectionId }, { name: name.trim() }, now);
};

// H2 «Змінити обкладинку».
export const setCollectionCover = (collectionId: string, cover: CollectionCover, now: number) => {
  const current = collection(collectionId);
  if (!current) return;
  putCollection({ ...current, cover });
  enqueue('collections', { id: collectionId }, { cover: coverValue(cover) }, now);
};

// H2 «Змінити порядок».
export const reorderCollection = (
  collectionId: string,
  recipeIds: readonly string[],
  now: number,
) => {
  const current = collection(collectionId);
  if (!current) return;
  const next = { ...current, recipeIds: [...recipeIds] };
  putCollection(next);
  queueMembership(next, now);
};

// H2 «Видалити колекцію» after the confirmation: the recipes stay in the book.
export const deleteCollection = (collectionId: string, now: number) => {
  if (!collection(collectionId)) return;
  useCollectionsStore.getState().remove(collectionId);
  enqueue('collections', { id: collectionId }, { deleted_at: iso(now) }, now);
};

// J1 «Ліміт книги»: my own recipes and the saved ones.
export const bookSize = (): number =>
  Object.keys(useOwnRecipesStore.getState().byId).length +
  Object.keys(useSavedRecipesStore.getState().byId).length;
