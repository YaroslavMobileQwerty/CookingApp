import type { Ingredient, Recipe, Step } from '~/domain/recipe/types';

import { targetKey } from './applyEdits';
import { editsFromCopy } from './diff';
import type { NotebookNote } from './types';

// D1 · a rewritten recipe (docs/03-screens.md, «Нотатки й правки»): what my handwriting changed on
// the original. The page lists the copy; this says which of its rows replace or add to the print,
// which printed rows are struck out, and which notes sit in the margin.
export interface RewrittenView {
  // The original's title, when I wrote another one over it.
  originalTitle?: string;
  // Copy row id → the printed row it replaces.
  replacedIngredients: ReadonlyMap<string, Ingredient>;
  addedIngredients: ReadonlySet<string>;
  struckIngredients: readonly Ingredient[];
  replacedSteps: ReadonlyMap<string, Step>;
  addedSteps: ReadonlySet<string>;
  struckSteps: readonly Step[];
  // `title`, `ingredient:<id>`, `step:<id>` → the note's text.
  notes: ReadonlyMap<string, string>;
}

export const noteKey = (note: NotebookNote): string =>
  note.target.kind === 'recipe' || !note.target.id
    ? 'title'
    : targetKey({ kind: note.target.kind, id: note.target.id });

export const rewrittenView = (
  snapshot: Recipe,
  copy: Recipe,
  notes: readonly NotebookNote[],
): RewrittenView => {
  const originalIngredients = new Map(snapshot.ingredients.map(item => [item.id, item]));
  const originalSteps = new Map(snapshot.steps.map(step => [step.id, step]));
  const replacedIngredients = new Map<string, Ingredient>();
  const addedIngredients = new Set<string>();
  const struckIngredients: Ingredient[] = [];
  const replacedSteps = new Map<string, Step>();
  const addedSteps = new Set<string>();
  const struckSteps: Step[] = [];
  let originalTitle: string | undefined;

  editsFromCopy(snapshot, copy).forEach(edit => {
    if (edit.target.kind === 'title') {
      if (edit.kind === 'replace') originalTitle = snapshot.title;
      return;
    }
    const { id } = edit.target;
    if (edit.target.kind === 'ingredient') {
      const original = originalIngredients.get(id);
      if (edit.kind === 'replace' && original) replacedIngredients.set(id, original);
      if (edit.kind === 'strike' && original) struckIngredients.push(original);
      if (edit.kind === 'add') addedIngredients.add(id);
      return;
    }
    const original = originalSteps.get(id);
    if (edit.kind === 'replace' && original) replacedSteps.set(id, original);
    if (edit.kind === 'strike' && original) struckSteps.push(original);
    if (edit.kind === 'add') addedSteps.add(id);
  });

  return {
    originalTitle,
    replacedIngredients,
    addedIngredients,
    struckIngredients,
    replacedSteps,
    addedSteps,
    struckSteps,
    notes: new Map(notes.map(note => [noteKey(note), note.text])),
  };
};
