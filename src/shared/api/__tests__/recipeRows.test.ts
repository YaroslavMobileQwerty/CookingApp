import { parallelTimers, plan } from '~/domain/cooking/planner';
import { mainProcess } from '~/domain/cooking/process';
import { parseRecipe } from '~/domain/recipe/schema';
import type { Recipe } from '~/domain/recipe/types';
import {
  BASE_AUTHOR_ID,
  type RecipeInsertRows,
  recipeFromRows,
  type RecipeRows,
  recipeToRows,
} from '~/shared/api/recipeRows';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

const NOW = '2026-12-06T12:00:00.000Z';

// What Supabase gives back for the inserted rows: defaults filled in.
const asStored = (rows: RecipeInsertRows): RecipeRows => ({
  recipe: {
    id: rows.recipe.id ?? 'generated',
    author_id: rows.recipe.author_id ?? null,
    title: rows.recipe.title,
    description: rows.recipe.description ?? '',
    cover_photo: rows.recipe.cover_photo ?? null,
    servings: rows.recipe.servings,
    difficulty: rows.recipe.difficulty ?? null,
    cuisine: rows.recipe.cuisine ?? null,
    tags: rows.recipe.tags ?? [],
    visibility: rows.recipe.visibility ?? 'public',
    moderation: 'pending',
    total_sec: rows.recipe.total_sec ?? null,
    parallel_timers: rows.recipe.parallel_timers ?? null,
    main_process: rows.recipe.main_process ?? null,
    locale: rows.recipe.locale,
    source: rows.recipe.source,
    field_clock: {},
    created_at: NOW,
    updated_at: NOW,
    deleted_at: null,
  },
  tracks: rows.tracks.map(track => ({ ...track, updated_at: NOW })),
  ingredients: rows.ingredients.map(ingredient => ({
    ...ingredient,
    product_id: ingredient.product_id ?? null,
    amount: ingredient.amount ?? null,
    group: ingredient.group ?? null,
    optional: ingredient.optional ?? false,
    updated_at: NOW,
  })),
  steps: rows.steps.map(step => ({
    ...step,
    photo: step.photo ?? null,
    timer_label: step.timer_label ?? null,
    ring_label: step.ring_label ?? null,
    action_label: step.action_label ?? null,
    duration_sec: step.duration_sec ?? null,
    heat: step.heat ?? null,
    depends_on: step.depends_on ?? [],
    reminders: step.reminders ?? null,
    ingredient_ids: step.ingredient_ids ?? [],
    updated_at: NOW,
  })),
});

const referenceRecipes = (): Recipe[] =>
  REFERENCE_RECIPES.map(input => {
    const parsed = parseRecipe(input);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.recipe;
  });

const firstRecipe = (): Recipe => {
  const [recipe] = referenceRecipes();
  if (!recipe) throw new Error('No reference recipes');
  return recipe;
};

describe('recipe rows', () => {
  it('stores and reads back every reference recipe unchanged', () => {
    referenceRecipes().forEach(recipe => {
      expect(recipeFromRows(asStored(recipeToRows(recipe)))).toEqual({ ok: true, recipe });
    });
  });

  it('keeps the order of tracks, ingredients and steps whatever order the rows come in', () => {
    const recipe = firstRecipe();
    const stored = asStored(recipeToRows(recipe));
    const shuffled = {
      ...stored,
      tracks: [...stored.tracks].reverse(),
      ingredients: [...stored.ingredients].reverse(),
      steps: [...stored.steps].reverse(),
    };

    expect(recipeFromRows(shuffled)).toEqual({ ok: true, recipe });
  });

  it('reads a recipe without an author as a base recipe, and writes it back without one', () => {
    const recipe = firstRecipe();
    const stored = asStored(recipeToRows(recipe));
    const base = recipeFromRows({ ...stored, recipe: { ...stored.recipe, author_id: null } });

    expect(base).toMatchObject({ ok: true, recipe: { authorId: BASE_AUTHOR_ID } });
    if (base.ok) expect(recipeToRows(base.recipe).recipe.author_id).toBeNull();
  });

  it('reports a row that does not fit the model instead of building half a recipe', () => {
    const recipe = firstRecipe();
    const stored = asStored(recipeToRows(recipe));
    const broken = {
      ...stored,
      steps: stored.steps.map((step, index) =>
        index === 0 ? { ...step, process: 'teleport' } : step,
      ),
    };

    expect(recipeFromRows(broken)).toMatchObject({ ok: false });
  });

  it('writes the time, parallel timers and main process a card shows (plan 4.2)', () => {
    const recipe = firstRecipe();
    const schedule = plan([recipe]);
    expect(recipeToRows(recipe).recipe).toMatchObject({
      total_sec: schedule.totalSec,
      parallel_timers: parallelTimers([recipe], schedule),
      main_process: mainProcess(recipe),
    });
  });

  it('writes the position of every part from its place in the recipe', () => {
    const recipe = firstRecipe();
    const rows = recipeToRows(recipe);

    expect(rows.steps.map(step => step.position)).toEqual(recipe.steps.map((_, index) => index));
    expect(rows.steps.every(step => step.recipe_id === recipe.id)).toBe(true);
  });
});
