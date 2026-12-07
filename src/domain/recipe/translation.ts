import type { Recipe, RecipeLocale } from './types';

// A recipe of the base in another release language (docs/05-open-questions.md, 34): only the
// words, keyed by the ids of the original. Amounts, times, tracks and the step graph stay in the
// original, so a translated recipe cooks exactly like it.

export interface StepTranslation {
  title: string;
  text: string;
  timerLabel?: string;
  ringLabel?: string;
  actionLabel?: string;
  // In the order of the original step's reminders.
  reminders?: string[];
}

export interface RecipeTranslation {
  recipeId: string;
  locale: RecipeLocale;
  title: string;
  description: string;
  attribution?: string;
  ingredients: Record<string, { name: string; group?: string }>;
  tracks: Record<string, string>;
  steps: Record<string, StepTranslation>;
}

// The recipe in the translation's language. Words the translation leaves out stay as they were.
export const translateRecipe = (recipe: Recipe, translation: RecipeTranslation): Recipe => ({
  ...recipe,
  locale: translation.locale,
  title: translation.title,
  description: translation.description,
  source: {
    ...recipe.source,
    ...(recipe.source.attribution !== undefined && translation.attribution !== undefined
      ? { attribution: translation.attribution }
      : {}),
  },
  ingredients: recipe.ingredients.map(ingredient => {
    const words = translation.ingredients[ingredient.id];
    if (!words) return ingredient;
    return {
      ...ingredient,
      name: words.name,
      ...(ingredient.group !== undefined && words.group !== undefined
        ? { group: words.group }
        : {}),
    };
  }),
  tracks: recipe.tracks.map(track => ({
    ...track,
    label: translation.tracks[track.id] ?? track.label,
  })),
  steps: recipe.steps.map(step => {
    const words = translation.steps[step.id];
    if (!words) return step;
    return {
      ...step,
      title: words.title,
      text: words.text,
      ...(step.timerLabel !== undefined && words.timerLabel !== undefined
        ? { timerLabel: words.timerLabel }
        : {}),
      ...(step.ringLabel !== undefined && words.ringLabel !== undefined
        ? { ringLabel: words.ringLabel }
        : {}),
      ...(step.actionLabel !== undefined && words.actionLabel !== undefined
        ? { actionLabel: words.actionLabel }
        : {}),
      ...(step.reminders
        ? {
            reminders: step.reminders.map((reminder, index) => ({
              ...reminder,
              text: words.reminders?.[index] ?? reminder.text,
            })),
          }
        : {}),
    };
  }),
});

// Every word of the recipe the translation does not cover, as a readable path. Empty means the
// translated recipe shows nothing in the original language.
export const missingTranslations = (recipe: Recipe, translation: RecipeTranslation): string[] => {
  const missing: string[] = [];
  if (recipe.source.attribution !== undefined && translation.attribution === undefined) {
    missing.push('attribution');
  }
  recipe.ingredients.forEach(ingredient => {
    const words = translation.ingredients[ingredient.id];
    if (!words) missing.push(`ingredients.${ingredient.id}`);
    else if (ingredient.group !== undefined && words.group === undefined) {
      missing.push(`ingredients.${ingredient.id}.group`);
    }
  });
  recipe.tracks.forEach(track => {
    if (translation.tracks[track.id] === undefined) missing.push(`tracks.${track.id}`);
  });
  recipe.steps.forEach(step => {
    const words = translation.steps[step.id];
    if (!words) {
      missing.push(`steps.${step.id}`);
      return;
    }
    (['timerLabel', 'ringLabel', 'actionLabel'] as const).forEach(field => {
      if (step[field] !== undefined && words[field] === undefined) {
        missing.push(`steps.${step.id}.${field}`);
      }
    });
    if ((step.reminders?.length ?? 0) !== (words.reminders?.length ?? 0)) {
      missing.push(`steps.${step.id}.reminders`);
    }
  });
  return missing;
};

const numbers = (text: string): string[] =>
  (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map(value => value.replace(',', '.')).sort();

const sameNumbers = (a: string, b: string) => numbers(a).join(' ') === numbers(b).join(' ');

// Everything a translation must cover, with the numbers left as they were: in a pipeline run and
// for «Перекласти» (D1).
export const checkTranslation = (recipe: Recipe, translation: RecipeTranslation): string[] => {
  const problems: string[] = [];
  if (translation.recipeId !== recipe.id) problems.push('recipeId');
  if (!translation.title.trim()) problems.push('title');
  if (recipe.description && !translation.description.trim()) problems.push('description');
  if (recipe.source.attribution !== undefined && !translation.attribution?.trim()) {
    problems.push('attribution');
  }
  recipe.ingredients.forEach(item => {
    const words = translation.ingredients[item.id];
    if (!words?.name.trim()) problems.push(`ingredient ${item.id}`);
    if (item.group !== undefined && !words?.group?.trim()) problems.push(`group ${item.id}`);
  });
  recipe.tracks.forEach(track => {
    if (!translation.tracks[track.id]?.trim()) problems.push(`track ${track.id}`);
  });
  recipe.steps.forEach(step => {
    const words = translation.steps[step.id];
    if (!words?.title.trim() || !words.text.trim()) {
      problems.push(`step ${step.id}`);
      return;
    }
    if (!sameNumbers(step.text, words.text)) problems.push(`step ${step.id} numbers`);
    if (step.timerLabel !== undefined && !words.timerLabel?.trim()) {
      problems.push(`timer ${step.id}`);
    }
    if ((step.reminders?.length ?? 0) !== (words.reminders?.length ?? 0)) {
      problems.push(`reminders ${step.id}`);
    }
  });
  return problems;
};

// The recipe's own words as a translation into `locale`: the stand-in translator of the pipeline
// and of the `ai` function while no model provider is chosen. Never shown as a real translation.
export const copyTranslation = (recipe: Recipe, locale: RecipeLocale): RecipeTranslation => ({
  recipeId: recipe.id,
  locale,
  title: recipe.title,
  description: recipe.description,
  ...(recipe.source.attribution !== undefined ? { attribution: recipe.source.attribution } : {}),
  ingredients: Object.fromEntries(
    recipe.ingredients.map(item => [
      item.id,
      { name: item.name, ...(item.group !== undefined ? { group: item.group } : {}) },
    ]),
  ),
  tracks: Object.fromEntries(recipe.tracks.map(track => [track.id, track.label])),
  steps: Object.fromEntries(
    recipe.steps.map(step => [
      step.id,
      {
        title: step.title,
        text: step.text,
        ...(step.timerLabel !== undefined ? { timerLabel: step.timerLabel } : {}),
        ...(step.ringLabel !== undefined ? { ringLabel: step.ringLabel } : {}),
        ...(step.actionLabel !== undefined ? { actionLabel: step.actionLabel } : {}),
        ...(step.reminders ? { reminders: step.reminders.map(item => item.text) } : {}),
      },
    ]),
  ),
});
