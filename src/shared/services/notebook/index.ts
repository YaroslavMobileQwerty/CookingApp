import { applyEdits } from '~/domain/notebook/applyEdits';
import { editsFromCopy, editsFromNotes, notesFromEdits } from '~/domain/notebook/diff';
import type { NotebookEdit } from '~/domain/notebook/types';
import type { Recipe } from '~/domain/recipe/types';
import { saveNotebookExtras, saveOwnRecipe } from '~/shared/services/book';
import { newUuid } from '~/shared/services/ids';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';

// E8 · Зошит on the device (plan 2.5). The copy goes to the book only on «Зберегти в мою книгу»;
// until then the edits live on the screen.

export interface OpenNotebook {
  snapshot: Recipe;
  edits: NotebookEdit[];
  // Set when the page is already my rewritten recipe: saving updates it.
  copyId?: string;
}

// D1 «Дописати своє»: someone's recipe opens clean; my rewritten one opens with my edits over its
// original.
export const openNotebook = (recipe: Recipe): OpenNotebook => {
  const entry = useNotebookStore.getState().byRecipe[recipe.id];
  if (!entry) return { snapshot: recipe, edits: [] };
  return {
    snapshot: entry.snapshot,
    edits: [...editsFromCopy(entry.snapshot, recipe), ...editsFromNotes(entry.notes)],
    copyId: recipe.id,
  };
};

// «Зберегти в мою книгу»: my recipe «за рецептом …» with the edits, kept whole on the device and
// queued for the server. A new copy stays private (docs/owner-questions.md).
export const saveNotebook = (input: {
  notebook: OpenNotebook;
  edits: readonly NotebookEdit[];
  authorId: string;
  now: number;
}): Recipe => {
  const { notebook, edits, authorId, now } = input;
  const id = notebook.copyId ?? newUuid();
  const previous = notebook.copyId ? useOwnRecipesStore.getState().byId[id] : undefined;
  const copy = {
    ...applyEdits(notebook.snapshot, edits, { id, authorId }),
    visibility: previous?.visibility ?? 'private',
  } satisfies Recipe;
  const previousNotes = useNotebookStore.getState().byRecipe[id]?.notes ?? [];
  const notes = notesFromEdits(edits, id, newUuid, now);
  saveOwnRecipe(copy, now);
  useNotebookStore
    .getState()
    .save(id, { parentId: notebook.snapshot.id, snapshot: notebook.snapshot, notes });
  saveNotebookExtras(id, notebook.snapshot, notes, previousNotes, now);
  return copy;
};
