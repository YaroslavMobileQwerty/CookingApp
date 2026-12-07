import { recipe, timerStep } from '~/domain/recipe/__tests__/fixtures';
import type { NotebookEdit } from '~/domain/notebook/types';
import { openNotebook, saveNotebook } from '~/shared/services/notebook';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSyncQueueStore } from '~/shared/store/syncQueue';

const ORIGINAL = recipe('11111111-1111-4111-8111-111111111111', [
  timerStep('boil', 600, { title: 'Варити', text: 'Варити 10 хв' }),
]);

const EDITS: NotebookEdit[] = [
  {
    kind: 'replace',
    target: { kind: 'step', id: 'boil' },
    value: { kind: 'step', text: 'Варити 8 хв', durationSec: 480 },
  },
  { kind: 'note', target: { kind: 'step', id: 'boil' }, text: 'солі менше' },
];

beforeEach(() => {
  useNotebookStore.setState({ byRecipe: {} });
  useOwnRecipesStore.setState({ byId: {} });
  useSyncQueueStore.setState({ entries: [] });
});

describe('notebook service', () => {
  it('someone else’s recipe opens clean', () => {
    expect(openNotebook(ORIGINAL)).toEqual({ snapshot: ORIGINAL, edits: [] });
  });

  it('«Зберегти в мою книгу» puts a private copy in the book with its original and notes', () => {
    const copy = saveNotebook({
      notebook: openNotebook(ORIGINAL),
      edits: EDITS,
      authorId: 'u1',
      now: 9,
    });

    expect(copy).toMatchObject({
      authorId: 'u1',
      visibility: 'private',
      source: { type: 'fork', parentRecipeId: ORIGINAL.id },
    });
    expect(copy.id).not.toBe(ORIGINAL.id);
    expect(useOwnRecipesStore.getState().byId[copy.id]).toEqual(copy);
    // The copy first, then its original and the note.
    expect(useSyncQueueStore.getState().entries.map(entry => entry.table)).toEqual([
      'recipes',
      'recipe_snapshots',
      'notes',
    ]);
    expect(useNotebookStore.getState().byRecipe[copy.id]).toMatchObject({
      parentId: ORIGINAL.id,
      snapshot: ORIGINAL,
      notes: [{ recipeId: copy.id, target: { kind: 'step', id: 'boil' }, text: 'солі менше' }],
    });
  });

  it('my rewritten recipe opens with my edits and saves in place', () => {
    const copy = saveNotebook({
      notebook: openNotebook(ORIGINAL),
      edits: EDITS,
      authorId: 'u1',
      now: 9,
    });

    const reopened = openNotebook(copy);
    expect(reopened).toEqual({ snapshot: ORIGINAL, edits: EDITS, copyId: copy.id });

    const again = saveNotebook({ notebook: reopened, edits: [EDITS[0]!], authorId: 'u1', now: 10 });
    expect(again.id).toBe(copy.id);
    expect(useNotebookStore.getState().byRecipe[copy.id]?.notes).toEqual([]);
  });
});
