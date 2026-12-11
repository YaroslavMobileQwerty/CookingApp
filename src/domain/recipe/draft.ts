import type { Unit } from '~/domain/units/types';

import type { UncertainField, UncertainMark } from '~/domain/ai/parallelize';
import { DISH_TYPES, type DishType } from '~/domain/search/filters';

import type {
  Ingredient,
  ProcessType,
  Recipe,
  RecipeLocale,
  Step,
  Track,
  TrackKind,
} from './types';

// A recipe being written in the editor (docs/06-interactions/E-create.md, E2–E4). Everything is
// optional while writing; `draftToRecipe` turns it into a recipe once it can be published.

// Limits from the E2–E4 tables.
export const DRAFT_LIMITS = {
  title: 80,
  description: 500,
  servingsMin: 1,
  servingsMax: 24,
  servingsDefault: 2,
  stepTitle: 40,
  stepText: 400,
  ringLabel: 14,
} as const;

export const EDITOR_STEPS = ['basics', 'ingredients', 'steps'] as const;
export type EditorStep = (typeof EDITOR_STEPS)[number];
// `pdf`: E1 «З PDF» (decision 11.12.2026).
export type DraftMethod = 'manual' | 'link' | 'ai' | 'pdf';

// E2 «Категорія» is the C2 dish type, kept as a recipe tag (decided 06.12.2026, Т31).
export const RECIPE_CATEGORIES = DISH_TYPES;
export type RecipeCategory = DishType;

const isCategory = (tag: string): tag is RecipeCategory =>
  (RECIPE_CATEGORIES as readonly string[]).includes(tag);

export const draftCategory = (draft: RecipeDraft): RecipeCategory | undefined =>
  draft.tags?.find(isCategory);

// One category at a time: choosing one replaces the dish type the recipe had.
export const setDraftCategory = (draft: RecipeDraft, category: RecipeCategory): RecipeDraft => ({
  ...draft,
  tags: [...(draft.tags ?? []).filter(tag => !isCategory(tag)), category],
});

// «Де» on a step card (E4) picks the track kind (decided 06.12.2026, Т32).
export const STEP_PLACES = [
  'pot',
  'pan',
  'oven',
  'grill',
  'multicooker',
  'board',
  'bowl',
  'kettle',
  'other',
] as const satisfies readonly TrackKind[];
export type StepPlace = (typeof STEP_PLACES)[number];

// «Де» picks the step's icon and animation: the process of the place.
export const PLACE_PROCESS: Record<StepPlace, ProcessType> = {
  pot: 'boil',
  pan: 'fry',
  oven: 'bake',
  grill: 'fry',
  multicooker: 'simmer',
  board: 'chop',
  bowl: 'mix',
  kettle: 'kettle',
  other: 'other',
};

// The place a step's track stands for; cookware the editor does not offer counts as «інше».
export const stepPlace = (tracks: readonly Track[], step: Step): StepPlace => {
  const kind = tracks.find(track => track.id === step.trackId)?.kind;
  return STEP_PLACES.find(place => place === kind) ?? 'other';
};

// «Що написати, коли готово» (E4): the calls offered, in the recipe's language; or own text.
export const RING_PRESETS = ['done', 'takeOff', 'drain', 'takeOut', 'flip'] as const;
export type RingPreset = (typeof RING_PRESETS)[number];

// «Додати групу» (E3): a heading such as «для соусу». In the draft an ingredient's `group` is the
// group's id, so renaming a heading does not touch its rows; the recipe gets the name.
export interface IngredientGroup {
  id: string;
  name: string;
}

// E7 · Перевірка плану: where the plan came from, the values the planner was unsure of, and which
// of them the author has looked at.
export type ReviewSource = 'import' | 'ai' | 'parallelize';

export interface DraftReview {
  source: ReviewSource;
  marks: UncertainMark[];
  // `reviewKey` of every confirmed mark.
  confirmed: string[];
  // Marks whose value the author changed.
  changed: number;
}

export interface RecipeDraft {
  id: string;
  method: DraftMethod;
  // Where the user stopped: «Продовжити чернетку» opens this step.
  step: EditorStep;
  createdAt: number;
  updatedAt: number;
  title: string;
  description: string;
  coverPhoto?: string;
  servings: number;
  visibility: 'public' | 'private';
  locale: RecipeLocale;
  // The recipe's tags; the E2 «Категорія» is the one that names a dish type.
  tags?: string[];
  // Kept in list order: rows without a group first, then each group's rows.
  ingredients: Ingredient[];
  ingredientGroups: IngredientGroup[];
  tracks: Track[];
  steps: Step[];
  // The steps before «Розкласти паралельно», for «Скасувати розкладку».
  beforeParallel?: { tracks: Track[]; steps: Step[] };
  review?: DraftReview;
}

export const emptyDraft = (input: {
  id: string;
  method: DraftMethod;
  now: number;
  visibility: 'public' | 'private';
  locale: RecipeLocale;
}): RecipeDraft => ({
  id: input.id,
  method: input.method,
  step: 'basics',
  createdAt: input.now,
  updatedAt: input.now,
  title: '',
  description: '',
  servings: DRAFT_LIMITS.servingsDefault,
  visibility: input.visibility,
  locale: input.locale,
  ingredients: [],
  ingredientGroups: [],
  tracks: [],
  steps: [],
});

// E2–E4 «Видалити чернетку»: nothing typed, picked or added yet, so it goes without asking.
export const isDraftBlank = (draft: RecipeDraft): boolean =>
  draft.title.trim() === '' &&
  draft.description.trim() === '' &&
  !draft.coverPhoto &&
  draft.servings === DRAFT_LIMITS.servingsDefault &&
  (draft.tags ?? []).length === 0 &&
  draft.ingredients.length === 0 &&
  draft.steps.length === 0;

export const clampServings = (servings: number): number =>
  Math.min(DRAFT_LIMITS.servingsMax, Math.max(DRAFT_LIMITS.servingsMin, Math.round(servings)));

export type PublishIssue = 'titleMissing' | 'stepsMissing' | 'stepTitleMissing';

// What stops «Опублікувати» (E4 · Завершення): a title and at least one step, each with a short
// name. Ingredients are optional (E-create.md, «Припущення»).
export const publishIssues = (draft: RecipeDraft): PublishIssue[] => {
  const issues: PublishIssue[] = [];
  if (draft.title.trim().length === 0) issues.push('titleMissing');
  if (draft.steps.length === 0) issues.push('stepsMissing');
  if (draft.steps.some(step => step.title.trim().length === 0)) issues.push('stepTitleMissing');
  return issues;
};

// The track for a place: the draft's first track of that kind, or a new one. In the list view a
// recipe has one track per place; «Розкласти паралельно» may split them.
export const trackForPlace = (
  tracks: Track[],
  place: StepPlace,
  label: string,
): { track: Track; tracks: Track[] } => {
  const existing = tracks.find(track => track.kind === place);
  if (existing) return { track: existing, tracks };
  const track: Track = { id: `track-${place}`, kind: place, label };
  return { track, tracks: [...tracks, track] };
};

// Tracks no step uses any more are dropped, so the timeline shows only real cookware.
export const pruneTracks = (tracks: Track[], steps: Step[]): Track[] => {
  const used = new Set(steps.map(step => step.trackId));
  return tracks.filter(track => used.has(track.id));
};

// Removing a step also removes it from every `dependsOn`.
export const removeStep = (steps: Step[], stepId: string): Step[] =>
  steps
    .filter(step => step.id !== stepId)
    .map(step =>
      step.dependsOn.includes(stepId)
        ? { ...step, dependsOn: step.dependsOn.filter(id => id !== stepId) }
        : step,
    );

// Removing an ingredient also unticks it in every step.
export const removeIngredient = (draft: RecipeDraft, ingredientId: string): RecipeDraft => ({
  ...draft,
  ingredients: draft.ingredients.filter(ingredient => ingredient.id !== ingredientId),
  steps: draft.steps.map(step =>
    step.ingredientIds.includes(ingredientId)
      ? { ...step, ingredientIds: step.ingredientIds.filter(id => id !== ingredientId) }
      : step,
  ),
});

// E3's list: rows without a group, then each heading with its rows.
export type IngredientListItem =
  { kind: 'group'; group: IngredientGroup } | { kind: 'ingredient'; ingredient: Ingredient };

export const ingredientListItems = (draft: RecipeDraft): IngredientListItem[] => {
  const known = new Set(draft.ingredientGroups.map(group => group.id));
  const rows = (groupId: string | undefined): IngredientListItem[] =>
    draft.ingredients
      .filter(ingredient =>
        groupId === undefined
          ? ingredient.group === undefined || !known.has(ingredient.group)
          : ingredient.group === groupId,
      )
      .map(ingredient => ({ kind: 'ingredient', ingredient }));
  return [
    ...rows(undefined),
    ...draft.ingredientGroups.flatMap(group => [
      { kind: 'group', group } as const,
      ...rows(group.id),
    ]),
  ];
};

// After a drag (E3 · «Ручка перетягування»): a row belongs to the heading above it.
export const applyIngredientOrder = (
  draft: RecipeDraft,
  items: IngredientListItem[],
): RecipeDraft => {
  let groupId: string | undefined;
  const ingredients: Ingredient[] = [];
  const ingredientGroups: IngredientGroup[] = [];
  items.forEach(item => {
    if (item.kind === 'group') {
      groupId = item.group.id;
      ingredientGroups.push(item.group);
      return;
    }
    const { group: _group, ...ingredient } = item.ingredient;
    ingredients.push(groupId === undefined ? ingredient : { ...ingredient, group: groupId });
  });
  return { ...draft, ingredients, ingredientGroups };
};

// New rows go to the end of the list, under the last heading.
export const appendIngredients = (draft: RecipeDraft, added: Ingredient[]): RecipeDraft => {
  const last = draft.ingredientGroups.at(-1);
  return {
    ...draft,
    ingredients: [
      ...draft.ingredients,
      ...added.map(({ group: _group, ...ingredient }) =>
        last ? { ...ingredient, group: last.id } : ingredient,
      ),
    ],
  };
};

export const addIngredientGroup = (draft: RecipeDraft, id: string): RecipeDraft => ({
  ...draft,
  ingredientGroups: [...draft.ingredientGroups, { id, name: '' }],
});

export const updateIngredient = (
  draft: RecipeDraft,
  id: string,
  change: Partial<Omit<Ingredient, 'id'>>,
): RecipeDraft => ({
  ...draft,
  ingredients: draft.ingredients.map(ingredient =>
    ingredient.id === id ? { ...ingredient, ...change } : ingredient,
  ),
});

// E3 «Поле назви» typed by hand: the name is the author's own, so a link to a product it no
// longer names is dropped (docs/06-interactions/E-create.md, «продукту немає в підказках»).
export const renameIngredient = (draft: RecipeDraft, id: string, name: string): RecipeDraft => ({
  ...draft,
  ingredients: draft.ingredients.map(ingredient => {
    if (ingredient.id !== id) return ingredient;
    const { productId: _dropped, ...rest } = ingredient;
    return { ...rest, name };
  }),
});

// E3 «тап по підказці»: the product's name, the link and the product's typical unit when the
// catalogue has one (Т80). The amount stays, except that «за смаком» has none.
export const linkIngredient = (
  draft: RecipeDraft,
  id: string,
  product: { id: string; name: string; defaultUnit?: Unit },
): RecipeDraft => {
  const { defaultUnit } = product;
  const unit =
    defaultUnit === undefined
      ? {}
      : defaultUnit === 'toTaste'
        ? { unit: defaultUnit, amount: null }
        : { unit: defaultUnit };
  return updateIngredient(draft, id, { name: product.name, productId: product.id, ...unit });
};

export const emptyIngredient = (id: string, unit: Unit = 'g'): Ingredient => ({
  id,
  name: '',
  amount: null,
  unit,
  optional: false,
});

// Empty rows are not part of the recipe.
const filledIngredients = (ingredients: Ingredient[]): Ingredient[] =>
  ingredients.filter(ingredient => ingredient.name.trim().length > 0);

export const draftToRecipe = (draft: RecipeDraft, authorId: string): Recipe => {
  const groupNames = new Map(
    draft.ingredientGroups.map(group => [group.id, group.name.trim()] as const),
  );
  const ingredients = filledIngredients(draft.ingredients).map(({ group, ...ingredient }) => {
    const name = group === undefined ? '' : (groupNames.get(group) ?? '');
    return {
      ...ingredient,
      name: ingredient.name.trim(),
      ...(name ? { group: name } : {}),
    };
  });
  const known = new Set(ingredients.map(ingredient => ingredient.id));
  const steps = draft.steps.map(step => ({
    ...step,
    title: step.title.trim(),
    text: step.text.trim(),
    ingredientIds: step.ingredientIds.filter(id => known.has(id)),
  }));
  return {
    id: draft.id,
    authorId,
    title: draft.title.trim(),
    description: draft.description.trim(),
    ...(draft.coverPhoto ? { coverPhoto: draft.coverPhoto } : {}),
    servings: draft.servings,
    tags: draft.tags ?? [],
    visibility: draft.visibility,
    locale: draft.locale,
    source: { type: draft.method === 'ai' ? 'ai' : draft.method === 'link' ? 'import' : 'manual' },
    ingredients,
    tracks: pruneTracks(draft.tracks, steps),
    steps,
  };
};

// A recipe opened for editing (E7 «Редагувати»): the editor starts on the basics.
export const recipeToDraft = (
  recipe: Recipe,
  input: { method: DraftMethod; now: number },
): RecipeDraft => {
  const names = [
    ...new Set(
      recipe.ingredients.flatMap(ingredient => (ingredient.group ? [ingredient.group] : [])),
    ),
  ];
  const ingredientGroups = names.map((name, index) => ({ id: `group-${index + 1}`, name }));
  const idOf = new Map(ingredientGroups.map(group => [group.name, group.id] as const));
  const ungrouped = recipe.ingredients.filter(ingredient => !ingredient.group);
  const grouped = ingredientGroups.flatMap(group =>
    recipe.ingredients
      .filter(ingredient => ingredient.group === group.name)
      .map(ingredient => ({ ...ingredient, group: idOf.get(group.name) ?? group.id })),
  );
  return {
    id: recipe.id,
    method: input.method,
    step: 'basics',
    createdAt: input.now,
    updatedAt: input.now,
    title: recipe.title,
    description: recipe.description,
    ...(recipe.coverPhoto ? { coverPhoto: recipe.coverPhoto } : {}),
    servings: recipe.servings,
    visibility: recipe.visibility,
    locale: recipe.locale,
    tags: recipe.tags,
    ingredients: [...ungrouped, ...grouped],
    ingredientGroups,
    tracks: recipe.tracks,
    steps: recipe.steps,
  };
};

// E4 «Наступний крок чекає на таймер» (decision of 07.12.2026). The editor no longer asks for the
// attention type or «Після кроку…»: a step with a timer is passive, one without is active, and each
// step waits for the nearest earlier step that holds the cook — one without a timer, or one with a
// timer whose toggle is on. Steps with a timer and the toggle off are passed over, so what follows
// runs while they tick. The toggle is not stored on its own: it reads as «the next step waits for
// this timer». The editor changes only the links the rule touches, so a layout from «Розкласти
// паралельно» or the AI keeps its other links; reordering by hand lays the list out again.
export const waitsForTimer = (steps: readonly Step[], id: string): boolean => {
  const index = steps.findIndex(step => step.id === id);
  const step = steps[index];
  const next = steps[index + 1];
  return step?.durationSec !== undefined && next?.dependsOn.includes(id) === true;
};

// Whether the step holds the cook, so the steps after it wait for it.
const holdsCook = (steps: readonly Step[], step: Step): boolean =>
  step.durationSec === undefined || waitsForTimer(steps, step.id);

const attentionOf = (step: Step): Step['attention'] =>
  step.durationSec === undefined ? 'active' : 'passive';

const sameLinks = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every(id => right.includes(id));

export const relinkSteps = (steps: readonly Step[], waiting: ReadonlySet<string>): Step[] => {
  let holder: string | undefined;
  return steps.map(step => {
    const linked: Step = {
      ...step,
      attention: attentionOf(step),
      dependsOn: holder ? [holder] : [],
    };
    if (step.durationSec === undefined || waiting.has(step.id)) holder = step.id;
    return linked;
  });
};

// The step stops holding the cook: whoever waited for it waits for what it waited for.
const passOver = (steps: readonly Step[], id: string): Step[] => {
  const before = steps.find(step => step.id === id)?.dependsOn ?? [];
  return steps.map(step =>
    step.dependsOn.includes(id)
      ? {
          ...step,
          dependsOn: [...new Set([...step.dependsOn.filter(link => link !== id), ...before])],
        }
      : step,
  );
};

// The step starts holding the cook: the steps after it that waited for what it waited for now wait
// for it, up to and including the next step that holds the cook.
const takeOver = (steps: readonly Step[], id: string): Step[] => {
  const index = steps.findIndex(step => step.id === id);
  const step = steps[index];
  if (!step) return [...steps];
  const holds = steps.map(item => holdsCook(steps, item));
  let isOpen = true;
  return steps.map((item, position) => {
    if (position <= index || !isOpen) return item;
    if (holds[position]) isOpen = false;
    return sameLinks(item.dependsOn, step.dependsOn) ? { ...item, dependsOn: [id] } : item;
  });
};

// Steps that wait for this one, directly or through others: no link may make the plan loop.
export const dependentSteps = (steps: readonly Step[], id: string): Set<string> => {
  const found = new Set<string>();
  const visit = (target: string) => {
    steps.forEach(step => {
      if (step.dependsOn.includes(target) && !found.has(step.id)) {
        found.add(step.id);
        visit(step.id);
      }
    });
  };
  visit(id);
  return found;
};

export const setWaitsForTimer = (draft: RecipeDraft, id: string, isOn: boolean): RecipeDraft => {
  const index = draft.steps.findIndex(step => step.id === id);
  const step = draft.steps[index];
  const next = draft.steps[index + 1];
  if (!step || !next || step.durationSec === undefined) return draft;
  if (isOn === waitsForTimer(draft.steps, id)) return draft;
  if (!isOn) return { ...draft, steps: passOver(draft.steps, id) };
  // On: the next step waits for this timer, then the steps the rule hands over.
  if (dependentSteps(draft.steps, next.id).has(id)) return draft;
  const linked = draft.steps.map(item =>
    item.id === next.id && !sameLinks(item.dependsOn, step.dependsOn)
      ? { ...item, dependsOn: [...item.dependsOn, id] }
      : item,
  );
  return { ...draft, steps: takeOver(linked, id) };
};

// E4 «Додати крок»: a new card at the end, done after the nearest step that holds the cook.
export const addStep = (
  draft: RecipeDraft,
  input: { id: string; place: StepPlace; placeLabel: string },
): RecipeDraft => {
  const { track, tracks } = trackForPlace(draft.tracks, input.place, input.placeLabel);
  const holder = [...draft.steps].reverse().find(step => holdsCook(draft.steps, step));
  const step: Step = {
    id: input.id,
    trackId: track.id,
    title: '',
    text: '',
    process: PLACE_PROCESS[input.place],
    attention: 'active',
    dependsOn: holder ? [holder.id] : [],
    ingredientIds: [],
  };
  return { ...draft, tracks, steps: [...draft.steps, step] };
};

export const updateStep = (
  draft: RecipeDraft,
  id: string,
  change: (step: Step) => Step,
): RecipeDraft => ({
  ...draft,
  steps: draft.steps.map(step => (step.id === id ? change(step) : step)),
});

export const setStepPlace = (
  draft: RecipeDraft,
  id: string,
  place: StepPlace,
  placeLabel: string,
): RecipeDraft => {
  const { track, tracks } = trackForPlace(draft.tracks, place, placeLabel);
  const steps = draft.steps.map(step =>
    step.id === id ? { ...step, trackId: track.id, process: PLACE_PROCESS[place] } : step,
  );
  return { ...draft, steps, tracks: pruneTracks(tracks, steps) };
};

// «Тривалість»: a step with a duration has a timer, and its timer label starts as the step's
// short name. «Без таймера» removes the timer and its label.
export const setStepDuration = (
  draft: RecipeDraft,
  id: string,
  durationSec: number | undefined,
): RecipeDraft =>
  updateStep(draft, id, step => {
    if (durationSec === undefined || durationSec <= 0) {
      const { durationSec: _duration, timerLabel: _label, ...rest } = step;
      return rest;
    }
    return { ...step, durationSec, timerLabel: step.timerLabel ?? step.title.trim() };
  });

// E4 «Тривалість»: the duration and the attention that follows from it. A step that gets a timer
// stops holding the cook (its toggle starts off); one that loses it holds the cook again.
export const setLinkedStepDuration = (
  draft: RecipeDraft,
  id: string,
  durationSec: number | undefined,
): RecipeDraft => {
  const step = draft.steps.find(item => item.id === id);
  if (!step) return draft;
  const steps = updateStep(setStepDuration(draft, id, durationSec), id, item => ({
    ...item,
    attention: attentionOf(item),
  })).steps;
  const wasHolding = holdsCook(draft.steps, step);
  const hasTimer = steps.find(item => item.id === id)?.durationSec !== undefined;
  // A timer that was there keeps its toggle; a new one starts with it off.
  const isHolding = !hasTimer || (step.durationSec !== undefined && wasHolding);
  if (wasHolding === isHolding) return { ...draft, steps };
  return { ...draft, steps: isHolding ? takeOver(steps, id) : passOver(steps, id) };
};

export const removeDraftStep = (draft: RecipeDraft, id: string): RecipeDraft => {
  const steps = removeStep(passOver(draft.steps, id), id);
  return { ...draft, steps, tracks: pruneTracks(draft.tracks, steps) };
};

// Dragging the cards sets the order by hand: the list is laid out again by the rule, each timer
// keeping its toggle.
export const reorderSteps = (draft: RecipeDraft, ids: readonly string[]): RecipeDraft => {
  const byId = new Map(draft.steps.map(step => [step.id, step] as const));
  const waiting = new Set(
    draft.steps.filter(step => waitsForTimer(draft.steps, step.id)).map(step => step.id),
  );
  const ordered = ids.flatMap(id => {
    const step = byId.get(id);
    return step ? [step] : [];
  });
  return { ...draft, steps: relinkSteps(ordered, waiting) };
};

// «Розкласти паралельно»: the tracks and steps the planner proposed, with the ones before kept
// for «Скасувати розкладку».
export const applyParallel = (
  draft: RecipeDraft,
  proposal: { tracks: Track[]; steps: Step[] },
): RecipeDraft => ({
  ...draft,
  beforeParallel: draft.beforeParallel ?? { tracks: draft.tracks, steps: draft.steps },
  tracks: proposal.tracks,
  steps: proposal.steps,
});

export const revertParallel = (draft: RecipeDraft): RecipeDraft => {
  if (!draft.beforeParallel) return draft;
  const { beforeParallel, ...rest } = draft;
  return { ...rest, tracks: beforeParallel.tracks, steps: beforeParallel.steps };
};

export const reviewKey = (mark: { stepId: string; field: UncertainField }): string =>
  `${mark.stepId}:${mark.field}`;

// The doubts E7 still asks about. A doubt about attention is never asked (`settleDoubts`), also on
// a draft made before that decision.
export const unconfirmedMarks = (review: DraftReview): UncertainMark[] =>
  review.marks.filter(
    mark => mark.field !== 'attention' && !review.confirmed.includes(reviewKey(mark)),
  );

export const confirmReviewMark = (
  draft: RecipeDraft,
  mark: { stepId: string; field: UncertainField },
  isChanged: boolean,
): RecipeDraft => {
  if (!draft.review) return draft;
  const key = reviewKey(mark);
  if (draft.review.confirmed.includes(key)) return draft;
  return {
    ...draft,
    review: {
      ...draft.review,
      confirmed: [...draft.review.confirmed, key],
      changed: draft.review.changed + (isChanged ? 1 : 0),
    },
  };
};
