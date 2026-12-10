import { mockGenerate } from '~/domain/ai/mockGenerate';
import { emptyDraft, type RecipeDraft } from '~/domain/recipe/draft';
import {
  addToCollection,
  createCollection,
  deleteCollection,
  deleteOwnRecipe,
  publishDraft,
  removeFromCollection,
  renameCollection,
  reorderCollection,
  restoreToCollection,
  saveRecipe,
  setCollectionCover,
  setRecipeVisibility,
  startGeneratedDraft,
  unsaveRecipe,
} from '~/shared/services/book';
import { PARTS_FIELD } from '~/shared/services/sync';
import { useCollectionsStore } from '~/shared/store/collections';
import { useDraftsStore } from '~/shared/store/drafts';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSyncQueueStore } from '~/shared/store/syncQueue';

const DRAFT: RecipeDraft = {
  ...emptyDraft({
    id: '11111111-1111-4111-8111-111111111111',
    method: 'manual',
    now: 1,
    visibility: 'private',
    locale: 'uk',
  }),
  title: 'Тост',
  tracks: [{ id: 'track-pan', kind: 'pan', label: 'Сковорідка' }],
  steps: [
    {
      id: 's1',
      trackId: 'track-pan',
      title: 'Підсмажити хліб',
      text: '',
      process: 'fry',
      attention: 'active',
      dependsOn: [],
      ingredientIds: [],
    },
  ],
};

beforeEach(() => {
  useDraftsStore.setState({ byId: { [DRAFT.id]: DRAFT } });
  useOwnRecipesStore.setState({ byId: {} });
  useSyncQueueStore.setState({ entries: [] });
});

describe('publishDraft', () => {
  it('keeps the recipe on the device, queues it for the server and drops the draft', () => {
    const recipe = publishDraft(DRAFT, 'u1', 500);

    expect(useOwnRecipesStore.getState().byId[DRAFT.id]).toEqual(recipe);
    expect(useDraftsStore.getState().byId[DRAFT.id]).toBeUndefined();
    const [entry] = useSyncQueueStore.getState().entries;
    expect(entry).toMatchObject({ table: 'recipes', key: { id: DRAFT.id } });
    expect(entry?.values).toMatchObject({ title: 'Тост', author_id: 'u1' });
    expect(entry?.values[PARTS_FIELD]).toMatchObject({
      tracks: [{ id: 'track-pan', position: 0 }],
      steps: [{ id: 's1', track_id: 'track-pan' }],
    });
    expect(entry?.clock.title).toBe(500);
  });
});

describe('book changes', () => {
  beforeEach(() => {
    useSavedRecipesStore.setState({ byId: {} });
    useCollectionsStore.setState({ byId: {} });
    useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
    useNotebookStore.setState({ byRecipe: {} });
  });

  const entry = (table: string) =>
    useSyncQueueStore.getState().entries.filter(item => item.table === table);

  it('saves and unsaves a recipe on the device and queues the row by recipe', () => {
    saveRecipe('r1', 10);
    expect(useSavedRecipesStore.getState().byId).toEqual({ r1: 10 });
    unsaveRecipe('r1', 20);
    expect(useSavedRecipesStore.getState().byId).toEqual({});
    const [row] = entry('saved_recipes');
    expect(row?.key).toEqual({ recipe_id: 'r1' });
    expect(row?.values.deleted_at).toBe(new Date(20).toISOString());
  });

  it('deletes my recipe with its original, notes and place in collections', () => {
    const recipe = publishDraft(DRAFT, 'u1', 500);
    useNotebookStore.getState().save(recipe.id, {
      parentId: 'p',
      snapshot: recipe,
      notes: [
        {
          id: 'n1',
          recipeId: recipe.id,
          target: { kind: 'recipe' },
          text: 'Менше солі',
          createdAt: 1,
        },
      ],
    });
    const collection = createCollection(' Свята ', 600, recipe.id);
    expect(collection.name).toBe('Свята');

    // An edit of it was left unfinished, and it was opened lately.
    useDraftsStore.getState().save({ ...DRAFT, id: recipe.id });
    useRecentRecipesStore.getState().open(recipe.id);
    deleteOwnRecipe(recipe.id, 700);

    expect(useOwnRecipesStore.getState().byId[recipe.id]).toBeUndefined();
    expect(useDraftsStore.getState().byId[recipe.id]).toBeUndefined();
    expect(useRecentRecipesStore.getState().ids).not.toContain(recipe.id);
    expect(useNotebookStore.getState().byRecipe[recipe.id]).toBeUndefined();
    expect(useCollectionsStore.getState().byId[collection.id]?.recipeIds).toEqual([]);
    expect(entry('recipe_snapshots')[0]?.values.deleted_at).toBeTruthy();
    expect(entry('notes')[0]?.key).toEqual({ id: 'n1' });
    expect(
      entry('collection_recipes').find(item => item.key.recipe_id === recipe.id)?.values.deleted_at,
    ).toBeTruthy();
  });

  it('changes visibility of my recipe only', () => {
    const recipe = publishDraft(DRAFT, 'u1', 500);
    setRecipeVisibility(recipe.id, 'public', 600);
    expect(useOwnRecipesStore.getState().byId[recipe.id]?.visibility).toBe('public');
    setRecipeVisibility('someone-else', 'private', 600);
    expect(useOwnRecipesStore.getState().byId['someone-else']).toBeUndefined();
  });

  it('removes from a collection and restores at the same place', () => {
    const collection = createCollection('Вечері', 1);
    addToCollection(collection.id, ['a', 'b', 'c'], 2);
    const index = removeFromCollection(collection.id, 'b', 3);
    expect(index).toBe(1);
    restoreToCollection(collection.id, 'b', index, 4);
    expect(useCollectionsStore.getState().byId[collection.id]?.recipeIds).toEqual(['a', 'b', 'c']);
    reorderCollection(collection.id, ['c', 'a', 'b'], 5);
    renameCollection(collection.id, ' Швидкі ', 6);
    setCollectionCover(collection.id, { kind: 'recipe', recipeId: 'a' }, 7);
    const stored = useCollectionsStore.getState().byId[collection.id];
    expect(stored?.recipeIds).toEqual(['c', 'a', 'b']);
    expect(stored?.name).toBe('Швидкі');
    expect(entry('collections')[0]?.values.cover).toEqual({ recipeId: 'a' });
    deleteCollection(collection.id, 8);
    expect(useCollectionsStore.getState().byId[collection.id]).toBeUndefined();
  });
});

describe('startGeneratedDraft', () => {
  it('turns an E6 answer into a device draft for E7 with the unsure values', () => {
    useDraftsStore.setState({ byId: {} });
    const { recipe, uncertain } = mockGenerate(
      { locale: 'uk', prompt: 'суп', chips: [], products: [] },
      { recipeId: 'mock-1', authorId: 'mock-user' },
    );

    const draft = startGeneratedDraft({ recipe, marks: uncertain, visibility: 'private', now: 5 });

    expect(draft.id).not.toBe('mock-1');
    expect(draft).toMatchObject({
      method: 'ai',
      visibility: 'private',
      title: 'Суп',
      review: { source: 'ai', marks: uncertain, confirmed: [], changed: 0 },
    });
    expect(useDraftsStore.getState().byId[draft.id]).toEqual(draft);
  });
});
