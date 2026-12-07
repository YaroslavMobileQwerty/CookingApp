import type { Ingredient, Recipe, Step, Track } from '~/domain/recipe/types';

import type { IngredientValue, NotebookEdit, NotebookTarget, RowTarget, StepValue } from './types';

const OTHER_TRACK: Track = { id: 'track-other', kind: 'other', label: '' };

export const targetKey = (target: NotebookTarget): string =>
  target.kind === 'title' ? 'title' : `${target.kind}:${target.id}`;

const slot = (edit: NotebookEdit) => (edit.kind === 'note' ? 'note' : 'change');

// One change (replace, strike or add) and one note per row.
export const editKey = (edit: NotebookEdit): string => `${slot(edit)}:${targetKey(edit.target)}`;

// A new edit takes the place of the old one on the same row, so «Змінити» does not stack.
export const setEdit = (edits: readonly NotebookEdit[], edit: NotebookEdit): NotebookEdit[] => {
  const key = editKey(edit);
  const index = edits.findIndex(item => editKey(item) === key);
  if (index === -1) return [...edits, edit];
  return edits.map((item, position) => (position === index ? edit : item));
};

// «Повернути як було»: the row's change goes; an added row goes with its note.
export const revertChange = (
  edits: readonly NotebookEdit[],
  target: NotebookTarget,
): NotebookEdit[] => {
  const key = targetKey(target);
  const change = changeFor(edits, target);
  return edits.filter(
    edit => targetKey(edit.target) !== key || (edit.kind === 'note' && change?.kind !== 'add'),
  );
};

export const revertNote = (
  edits: readonly NotebookEdit[],
  target: NotebookTarget,
): NotebookEdit[] =>
  edits.filter(edit => !(edit.kind === 'note' && targetKey(edit.target) === targetKey(target)));

export const changeFor = (
  edits: readonly NotebookEdit[],
  target: NotebookTarget,
): Exclude<NotebookEdit, { kind: 'note' }> | undefined =>
  edits.find(
    (edit): edit is Exclude<NotebookEdit, { kind: 'note' }> =>
      edit.kind !== 'note' && targetKey(edit.target) === targetKey(target),
  );

export const noteFor = (
  edits: readonly NotebookEdit[],
  target: NotebookTarget,
): string | undefined => {
  const note = edits.find(
    edit => edit.kind === 'note' && targetKey(edit.target) === targetKey(target),
  );
  return note?.kind === 'note' ? note.text : undefined;
};

// A replacement that writes back what the original says is not an edit.
export const isSameAsOriginal = (snapshot: Recipe, edit: NotebookEdit): boolean => {
  if (edit.kind !== 'replace') return false;
  const { target, value } = edit;
  if (target.kind === 'title')
    return value.kind === 'title' && value.title.trim() === snapshot.title;
  if (target.kind === 'ingredient') {
    const original = snapshot.ingredients.find(item => item.id === target.id);
    return (
      value.kind === 'ingredient' &&
      original !== undefined &&
      value.name.trim() === original.name &&
      value.unit === original.unit &&
      (value.unit === 'toTaste' || value.amount === original.amount)
    );
  }
  const original = snapshot.steps.find(item => item.id === target.id);
  return (
    value.kind === 'step' &&
    original !== undefined &&
    value.text.trim() === (original.text || original.title) &&
    value.durationSec === original.durationSec
  );
};

// `notebook_saved` {edits_count, notes_count}.
export const editCounts = (edits: readonly NotebookEdit[]) => ({
  edits: edits.filter(edit => edit.kind !== 'note').length,
  notes: edits.filter(edit => edit.kind === 'note').length,
});

const isStruck = (edits: readonly NotebookEdit[], target: RowTarget) =>
  changeFor(edits, target)?.kind === 'strike';

const ingredientFrom = (
  base: Ingredient | undefined,
  id: string,
  value: IngredientValue,
): Ingredient => {
  const name = value.name.trim();
  const isSameProduct = base !== undefined && base.name === name;
  return {
    ...(base ?? { optional: false }),
    id,
    name,
    amount: value.unit === 'toTaste' ? null : value.amount,
    unit: value.unit,
    productId: isSameProduct ? base.productId : undefined,
  };
};

const withDuration = (step: Step, durationSec: number | undefined): Step => {
  if (durationSec === undefined) {
    const { durationSec: _duration, timerLabel: _label, ...rest } = step;
    return rest;
  }
  return { ...step, durationSec, timerLabel: step.timerLabel ?? step.title };
};

const replacedStep = (step: Step, value: StepValue): Step =>
  withDuration({ ...step, text: value.text.trim() }, value.durationSec);

// A struck step leaves the plan; the steps that waited for it wait for what it waited for.
const liveDependencies = (
  stepId: string,
  byId: ReadonlyMap<string, Step>,
  struck: ReadonlySet<string>,
  seen = new Set<string>(),
): string[] => {
  if (seen.has(stepId)) return [];
  seen.add(stepId);
  if (!struck.has(stepId)) return [stepId];
  const step = byId.get(stepId);
  return (step?.dependsOn ?? []).flatMap(dep => liveDependencies(dep, byId, struck, seen));
};

// My copy: the snapshot with the edits on top. Struck ingredients and steps do not take part in
// cooking and shopping; added rows go to the end of their list.
export const applyEdits = (
  snapshot: Recipe,
  edits: readonly NotebookEdit[],
  copy: { id: string; authorId: string },
): Recipe => {
  const titleEdit = changeFor(edits, { kind: 'title' });
  const title =
    titleEdit?.kind === 'replace' && titleEdit.value.kind === 'title'
      ? titleEdit.value.title.trim()
      : snapshot.title;

  const kept = snapshot.ingredients.flatMap(ingredient => {
    const target: RowTarget = { kind: 'ingredient', id: ingredient.id };
    const change = changeFor(edits, target);
    if (change?.kind === 'strike') return [];
    if (change?.kind === 'replace' && change.value.kind === 'ingredient')
      return [ingredientFrom(ingredient, ingredient.id, change.value)];
    return [ingredient];
  });
  const added = edits.flatMap(edit =>
    edit.kind === 'add' && edit.value.kind === 'ingredient'
      ? [ingredientFrom(undefined, edit.target.id, edit.value)]
      : [],
  );
  const ingredients = [...kept, ...added];
  const ingredientIds = new Set(ingredients.map(ingredient => ingredient.id));

  const byId = new Map(snapshot.steps.map(step => [step.id, step]));
  const struck = new Set(
    snapshot.steps
      .filter(step => isStruck(edits, { kind: 'step', id: step.id }))
      .map(step => step.id),
  );
  const keptSteps = snapshot.steps
    .filter(step => !struck.has(step.id))
    .map(step => {
      const change = changeFor(edits, { kind: 'step', id: step.id });
      const base: Step = {
        ...step,
        dependsOn: [...new Set(step.dependsOn.flatMap(dep => liveDependencies(dep, byId, struck)))],
        ingredientIds: step.ingredientIds.filter(id => ingredientIds.has(id)),
      };
      return change?.kind === 'replace' && change.value.kind === 'step'
        ? replacedStep(base, change.value)
        : base;
    });

  let tracks = snapshot.tracks;
  const addedSteps: Step[] = [];
  edits.forEach(edit => {
    if (edit.kind !== 'add' || edit.value.kind !== 'step') return;
    const previous = addedSteps.at(-1) ?? keptSteps.at(-1);
    let trackId = previous?.trackId ?? tracks[0]?.id;
    if (!trackId) {
      tracks = [...tracks, OTHER_TRACK];
      trackId = OTHER_TRACK.id;
    }
    const text = edit.value.text.trim();
    addedSteps.push(
      withDuration(
        {
          id: edit.target.id,
          trackId,
          title: text,
          text: '',
          process: 'other',
          attention: 'active',
          dependsOn: previous ? [previous.id] : [],
          ingredientIds: [],
        },
        edit.value.durationSec,
      ),
    );
  });

  return {
    ...snapshot,
    id: copy.id,
    authorId: copy.authorId,
    title,
    source: {
      type: 'fork',
      parentRecipeId: snapshot.id,
      url: snapshot.source.url,
      provider: snapshot.source.provider,
      license: snapshot.source.license,
      attribution: snapshot.source.attribution,
      modified: true,
    },
    ingredients,
    tracks,
    steps: [...keptSteps, ...addedSteps],
  };
};
