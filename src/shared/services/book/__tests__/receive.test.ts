import { parseRecipe } from '~/domain/recipe/schema';
import type { Recipe } from '~/domain/recipe/types';
import { recipeToRows } from '~/shared/api/recipeRows';
import { SyncFailure } from '~/shared/api/syncBackend';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';
import { receiveBook } from '~/shared/services/book';
import { reportError } from '~/shared/services/crashReporting';
import { pullChanges, readRecipeParts, type RemoteRow } from '~/shared/services/sync';
import { useCollectionsStore } from '~/shared/store/collections';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import type { SyncTable } from '~/shared/store/syncQueue';
import { useSyncQueueStore } from '~/shared/store/syncQueue';

jest.mock('~/shared/services/sync', () => ({
  ...jest.requireActual('~/shared/services/sync'),
  pullChanges: jest.fn(),
  readRecipeParts: jest.fn(),
}));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const parsed = parseRecipe(REFERENCE_RECIPES[0]);
if (!parsed.ok) throw new Error(parsed.error);
const RECIPE: Recipe = {
  ...parsed.recipe,
  id: 'aaaaaaaa-0000-4000-8000-000000000001',
  authorId: 'u1',
};

const row = (
  key: Record<string, string>,
  values: Record<string, unknown>,
  clock = {},
): RemoteRow => ({
  key,
  values,
  clock,
  updatedAt: '2026-12-06T10:00:00Z',
});

// Rows per table, as the server would hand them over.
const serve = (rowsByTable: Partial<Record<SyncTable, RemoteRow[]>>) =>
  jest.mocked(pullChanges).mockImplementation(async (table, onRows) => {
    const rows = rowsByTable[table] ?? [];
    if (rows.length > 0) await onRows(rows);
    return rows.length;
  });

const recipeRow = (recipe: Recipe, clock: Record<string, number> = {}) => {
  const rows = recipeToRows(recipe);
  const { id: _id, ...values } = rows.recipe;
  jest.mocked(readRecipeParts).mockResolvedValue({
    [recipe.id]: { tracks: rows.tracks, ingredients: rows.ingredients, steps: rows.steps },
  });
  return row({ id: recipe.id }, { ...values, created_at: '2026-12-05T10:00:00Z' }, clock);
};

beforeEach(() => {
  jest.mocked(pullChanges).mockReset();
  jest.mocked(readRecipeParts).mockReset();
  jest.mocked(reportError).mockReset();
  useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
  useSavedRecipesStore.setState({ byId: {} });
  useCollectionsStore.setState({ byId: {} });
  useNotebookStore.setState({ byRecipe: {} });
  useSyncQueueStore.setState({ entries: [] });
  usePhotoUploadsStore.setState({ localByPath: {} });
});

describe('receiveBook', () => {
  it('2.6 · a recipe written on another device lands in my recipes whole', async () => {
    serve({ recipes: [recipeRow(RECIPE)] });

    await receiveBook();

    expect(readRecipeParts).toHaveBeenCalledWith([RECIPE.id]);
    expect(useOwnRecipesStore.getState().byId[RECIPE.id]).toEqual(RECIPE);
    expect(useOwnRecipesStore.getState().addedAt[RECIPE.id]).toBe(
      Date.parse('2026-12-05T10:00:00Z'),
    );
  });

  it('2.6 · a field still waiting in the queue with a newer clock stays as on this device', async () => {
    serve({ recipes: [recipeRow({ ...RECIPE, title: 'З планшета' }, { title: 100 })] });
    useSyncQueueStore
      .getState()
      .enqueue('recipes', { id: RECIPE.id }, { title: 'З телефона' }, 200);

    await receiveBook();

    expect(useOwnRecipesStore.getState().byId[RECIPE.id]?.title).toBe('З телефона');
  });

  it('2.6 · a recipe deleted on another device leaves this one', async () => {
    useOwnRecipesStore.getState().save(RECIPE, 1);
    serve({ recipes: [row({ id: RECIPE.id }, { deleted_at: '2026-12-06T10:00:00Z' })] });
    jest.mocked(readRecipeParts).mockResolvedValue({});

    await receiveBook();

    expect(useOwnRecipesStore.getState().byId[RECIPE.id]).toBeUndefined();
  });

  it('П10 · a photo picked on this device keeps showing from the device after the round trip', async () => {
    usePhotoUploadsStore.getState().remember('u1/r/cover.jpg', 'file:///docs/cover.jpg');
    serve({ recipes: [recipeRow({ ...RECIPE, coverPhoto: 'u1/r/cover.jpg' })] });

    await receiveBook();

    expect(useOwnRecipesStore.getState().byId[RECIPE.id]?.coverPhoto).toBe(
      'file:///docs/cover.jpg',
    );
  });

  it('2.6 · an original and its notes arrive into the notebook', async () => {
    serve({
      recipe_snapshots: [row({ recipe_id: 'copy' }, { original: RECIPE, deleted_at: null })],
      notes: [
        row(
          { id: 'n1' },
          {
            recipe_id: 'copy',
            target_kind: 'recipe',
            target_id: null,
            text: 'Смачно',
            created_at: '2026-12-06T10:00:00Z',
          },
        ),
        row({ id: 'n2' }, { recipe_id: 'other', target_kind: 'recipe', text: 'Без оригіналу' }),
      ],
    });

    await receiveBook();

    expect(useNotebookStore.getState().byRecipe.copy).toEqual({
      parentId: RECIPE.id,
      snapshot: RECIPE,
      notes: [
        {
          id: 'n1',
          recipeId: 'copy',
          target: { kind: 'recipe' },
          text: 'Смачно',
          createdAt: Date.parse('2026-12-06T10:00:00Z'),
        },
      ],
    });
    expect(useNotebookStore.getState().byRecipe.other).toBeUndefined();
  });

  it('2.6 · saved recipes and collections with their recipes arrive', async () => {
    useSavedRecipesStore.getState().save('gone', 1);
    serve({
      saved_recipes: [
        row({ recipe_id: 'base-1' }, { saved_at: '2026-12-06T10:00:00Z', deleted_at: null }),
        row({ recipe_id: 'gone' }, { deleted_at: '2026-12-06T10:00:00Z' }),
      ],
      collections: [
        row({ id: 'c1' }, { name: 'Свята', created_at: '2026-12-06T10:00:00Z', cover: null }),
      ],
      collection_recipes: [
        row({ collection_id: 'c1', recipe_id: 'base-2' }, { position: 1, deleted_at: null }),
        row({ collection_id: 'c1', recipe_id: 'base-1' }, { position: 0, deleted_at: null }),
        row({ collection_id: 'unknown', recipe_id: 'base-1' }, { position: 0, deleted_at: null }),
      ],
    });

    await receiveBook();

    expect(useSavedRecipesStore.getState().byId).toEqual({
      'base-1': Date.parse('2026-12-06T10:00:00Z'),
    });
    expect(useCollectionsStore.getState().byId).toEqual({
      c1: {
        id: 'c1',
        name: 'Свята',
        recipeIds: ['base-1', 'base-2'],
        createdAt: Date.parse('2026-12-06T10:00:00Z'),
      },
    });
  });

  it('pulls the tables in order: originals before notes, collections before their recipes', async () => {
    serve({});

    await receiveBook();

    expect(jest.mocked(pullChanges).mock.calls.map(([table]) => table)).toEqual([
      'recipes',
      'recipe_snapshots',
      'notes',
      'saved_recipes',
      'collections',
      'collection_recipes',
    ]);
  });

  it('stops quietly when the network goes away', async () => {
    jest.mocked(pullChanges).mockRejectedValue(new SyncFailure('network', 'offline'));

    await receiveBook();

    expect(pullChanges).toHaveBeenCalledTimes(1);
    expect(reportError).not.toHaveBeenCalled();
  });
});
