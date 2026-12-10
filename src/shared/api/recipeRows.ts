import { parallelTimers, plan } from '~/domain/cooking/planner';
import { mainProcess } from '~/domain/cooking/process';
import { parseRecipe, type ParseResult } from '~/domain/recipe/schema';
import type { PhotoCredit, Recipe } from '~/domain/recipe/types';

import type { Json, Tables, TablesInsert } from './types.gen';

// A recipe in the database is one `recipes` row plus its tracks, ingredients and steps
// (supabase/migrations/20261206120000_recipes_and_book.sql). These two functions are the only
// place that knows the column names.

// A recipe of the base has no author in the database.
export const BASE_AUTHOR_ID = 'base';

// The author of a recipe written before the account exists on the device. Its row goes without
// `author_id`, and the server fills in whoever sends it.
export const LOCAL_AUTHOR_ID = 'local';

const authorColumn = (authorId: string): Pick<TablesInsert<'recipes'>, 'author_id'> => {
  if (authorId === LOCAL_AUTHOR_ID) return {};
  return { author_id: authorId === BASE_AUTHOR_ID ? null : authorId };
};

export interface RecipeRows {
  recipe: Tables<'recipes'>;
  tracks: Tables<'recipe_tracks'>[];
  ingredients: Tables<'recipe_ingredients'>[];
  steps: Tables<'recipe_steps'>[];
}

export interface RecipeInsertRows {
  recipe: TablesInsert<'recipes'>;
  tracks: TablesInsert<'recipe_tracks'>[];
  ingredients: TablesInsert<'recipe_ingredients'>[];
  steps: TablesInsert<'recipe_steps'>[];
}

// jsonb columns hold plain JSON; the domain types are plain data without functions or dates.
const toJson = (value: unknown): Json => JSON.parse(JSON.stringify(value)) as Json;

// Null columns become absent fields, as the domain model has them.
const optional = <T>(value: T | null): T | undefined => (value === null ? undefined : value);

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;

// `cover_photo` is `{ file, author?, license?, sourceUrl?, blurhash? }` (docs/02-architecture.md).
export const coverOf = (
  cover: Json | null,
): Pick<Recipe, 'coverPhoto' | 'coverCredit' | 'coverBlurhash'> => {
  if (!cover || typeof cover !== 'object' || Array.isArray(cover)) return {};
  if (typeof cover.file !== 'string') return {};
  const credit: PhotoCredit = {};
  if (typeof cover.author === 'string') credit.author = cover.author;
  if (typeof cover.license === 'string') credit.license = cover.license;
  if (typeof cover.sourceUrl === 'string') credit.sourceUrl = cover.sourceUrl;
  return {
    coverPhoto: cover.file,
    ...(Object.keys(credit).length > 0 ? { coverCredit: credit } : {}),
    ...(typeof cover.blurhash === 'string' ? { coverBlurhash: cover.blurhash } : {}),
  };
};

// Rows read from Supabase, checked against the recipe schema: a row that does not fit the model
// is reported, never shown half-built.
export const recipeFromRows = (rows: RecipeRows): ParseResult => {
  const { recipe } = rows;
  return parseRecipe({
    id: recipe.id,
    authorId: recipe.author_id ?? BASE_AUTHOR_ID,
    title: recipe.title,
    description: recipe.description,
    ...coverOf(recipe.cover_photo),
    servings: recipe.servings,
    difficulty: optional(recipe.difficulty),
    cuisine: optional(recipe.cuisine),
    tags: recipe.tags,
    visibility: recipe.visibility,
    locale: recipe.locale,
    source: recipe.source,
    tracks: [...rows.tracks].sort(byPosition).map(track => ({
      id: track.id,
      kind: track.kind,
      label: track.label,
    })),
    ingredients: [...rows.ingredients].sort(byPosition).map(ingredient => ({
      id: ingredient.id,
      productId: optional(ingredient.product_id),
      name: ingredient.name,
      amount: ingredient.amount,
      unit: ingredient.unit,
      group: optional(ingredient.group),
      optional: ingredient.optional,
    })),
    steps: [...rows.steps].sort(byPosition).map(step => ({
      id: step.id,
      trackId: step.track_id,
      title: step.title,
      text: step.text,
      photo: optional(step.photo),
      timerLabel: optional(step.timer_label),
      ringLabel: optional(step.ring_label),
      actionLabel: optional(step.action_label),
      process: step.process,
      durationSec: optional(step.duration_sec),
      attention: step.attention,
      heat: optional(step.heat),
      dependsOn: step.depends_on,
      reminders: optional(step.reminders),
      ingredientIds: step.ingredient_ids,
    })),
  });
};

// What a card shows and C2 filters by (plan 4.2): the server cannot plan a recipe, so the app
// writes the planner's answer with every save.
const cardColumns = (
  recipe: Recipe,
): Pick<TablesInsert<'recipes'>, 'total_sec' | 'parallel_timers' | 'main_process'> => {
  const schedule = plan([recipe]);
  return {
    total_sec: schedule.totalSec,
    parallel_timers: parallelTimers([recipe], schedule),
    main_process: mainProcess(recipe),
  };
};

// The rows that store a recipe. Order in the recipe becomes `position`.
export const recipeToRows = (recipe: Recipe): RecipeInsertRows => ({
  recipe: {
    ...cardColumns(recipe),
    id: recipe.id,
    ...authorColumn(recipe.authorId),
    title: recipe.title,
    description: recipe.description,
    cover_photo: recipe.coverPhoto
      ? (toJson({
          ...recipe.coverCredit,
          file: recipe.coverPhoto,
          ...(recipe.coverBlurhash ? { blurhash: recipe.coverBlurhash } : {}),
        }) ?? null)
      : null,
    servings: recipe.servings,
    difficulty: recipe.difficulty ?? null,
    cuisine: recipe.cuisine ?? null,
    tags: recipe.tags,
    visibility: recipe.visibility,
    locale: recipe.locale,
    source: toJson(recipe.source) ?? {},
  },
  tracks: recipe.tracks.map((track, position) => ({
    recipe_id: recipe.id,
    id: track.id,
    position,
    kind: track.kind,
    label: track.label,
  })),
  ingredients: recipe.ingredients.map((ingredient, position) => ({
    recipe_id: recipe.id,
    id: ingredient.id,
    position,
    product_id: ingredient.productId ?? null,
    name: ingredient.name,
    amount: ingredient.amount,
    unit: ingredient.unit,
    group: ingredient.group ?? null,
    optional: ingredient.optional,
  })),
  steps: recipe.steps.map((step, position) => ({
    recipe_id: recipe.id,
    id: step.id,
    position,
    track_id: step.trackId,
    title: step.title,
    text: step.text,
    photo: step.photo ? toJson(step.photo) : null,
    timer_label: step.timerLabel ?? null,
    ring_label: step.ringLabel ?? null,
    action_label: step.actionLabel ?? null,
    process: step.process,
    duration_sec: step.durationSec ?? null,
    attention: step.attention,
    heat: step.heat === undefined ? null : toJson(step.heat),
    depends_on: step.dependsOn,
    reminders: step.reminders ? toJson(step.reminders) : null,
    ingredient_ids: step.ingredientIds,
  })),
});
