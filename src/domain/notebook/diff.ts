import type { Recipe } from '~/domain/recipe/types';

import type { NotebookEdit, NotebookNote, NotebookTarget } from './types';

// Reading a saved copy back as edits: what differs from the snapshot is what the user wrote
// (docs/02-architecture.md «Правки»). Notes are kept apart and come back as note edits.
export const editsFromCopy = (snapshot: Recipe, copy: Recipe): NotebookEdit[] => {
  const edits: NotebookEdit[] = [];
  if (copy.title !== snapshot.title)
    edits.push({
      kind: 'replace',
      target: { kind: 'title' },
      value: { kind: 'title', title: copy.title },
    });

  const copyIngredients = new Map(copy.ingredients.map(item => [item.id, item]));
  snapshot.ingredients.forEach(original => {
    const target = { kind: 'ingredient' as const, id: original.id };
    const current = copyIngredients.get(original.id);
    if (!current) edits.push({ kind: 'strike', target });
    else if (
      current.name !== original.name ||
      current.amount !== original.amount ||
      current.unit !== original.unit
    )
      edits.push({
        kind: 'replace',
        target,
        value: {
          kind: 'ingredient',
          name: current.name,
          amount: current.amount,
          unit: current.unit,
        },
      });
  });
  const snapshotIngredients = new Set(snapshot.ingredients.map(item => item.id));
  copy.ingredients
    .filter(item => !snapshotIngredients.has(item.id))
    .forEach(item =>
      edits.push({
        kind: 'add',
        target: { kind: 'ingredient', id: item.id },
        value: { kind: 'ingredient', name: item.name, amount: item.amount, unit: item.unit },
      }),
    );

  const copySteps = new Map(copy.steps.map(step => [step.id, step]));
  snapshot.steps.forEach(original => {
    const target = { kind: 'step' as const, id: original.id };
    const current = copySteps.get(original.id);
    if (!current) edits.push({ kind: 'strike', target });
    else if (current.text !== original.text || current.durationSec !== original.durationSec)
      edits.push({
        kind: 'replace',
        target,
        value: { kind: 'step', text: current.text, durationSec: current.durationSec },
      });
  });
  const snapshotSteps = new Set(snapshot.steps.map(step => step.id));
  copy.steps
    .filter(step => !snapshotSteps.has(step.id))
    .forEach(step =>
      edits.push({
        kind: 'add',
        target: { kind: 'step', id: step.id },
        value: { kind: 'step', text: step.title, durationSec: step.durationSec },
      }),
    );
  return edits;
};

const noteTarget = (note: NotebookNote): NotebookTarget =>
  note.target.kind === 'recipe'
    ? { kind: 'title' }
    : { kind: note.target.kind, id: note.target.id ?? '' };

export const editsFromNotes = (notes: readonly NotebookNote[]): NotebookEdit[] =>
  notes.map(note => ({ kind: 'note', target: noteTarget(note), text: note.text }));

export const notesFromEdits = (
  edits: readonly NotebookEdit[],
  recipeId: string,
  makeId: () => string,
  now: number,
): NotebookNote[] =>
  edits.flatMap(edit =>
    edit.kind === 'note'
      ? [
          {
            id: makeId(),
            recipeId,
            target:
              edit.target.kind === 'title'
                ? { kind: 'recipe' }
                : { kind: edit.target.kind, id: edit.target.id },
            text: edit.text,
            createdAt: now,
          },
        ]
      : [],
  );
