import { mockParallelize } from '~/domain/ai/mockParallelize';
import {
  parallelizeRequestSchema,
  parseParallelizeResult,
  settleDoubts,
} from '~/domain/ai/parallelize';
import { parseRecipe } from '~/domain/recipe/schema';
import type { Recipe } from '~/domain/recipe/types';
import { validateRecipe } from '~/domain/recipe/validate';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

const IDS = { recipeId: 'r-new', authorId: 'u1' };

const referenceRecipes = (): Recipe[] =>
  REFERENCE_RECIPES.map(input => {
    const parsed = parseRecipe(input);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.recipe;
  });

const firstRecipe = (): Recipe => {
  const [recipe] = referenceRecipes();
  if (!recipe) throw new Error('reference set is empty');
  return recipe;
};

describe('parallelize request', () => {
  it('accepts recipe text and a whole recipe', () => {
    expect(
      parallelizeRequestSchema.safeParse({ kind: 'text', locale: 'uk', text: 'Зварити яйця' })
        .success,
    ).toBe(true);
    expect(
      parallelizeRequestSchema.safeParse({ kind: 'recipe', recipe: firstRecipe() }).success,
    ).toBe(true);
  });

  it('refuses empty and oversized text', () => {
    expect(
      parallelizeRequestSchema.safeParse({ kind: 'text', locale: 'uk', text: '  ' }).success,
    ).toBe(false);
    expect(
      parallelizeRequestSchema.safeParse({ kind: 'text', locale: 'uk', text: 'а'.repeat(12_001) })
        .success,
    ).toBe(false);
  });
});

describe('parseParallelizeResult', () => {
  it('accepts every reference recipe', () => {
    referenceRecipes().forEach(recipe => {
      expect(parseParallelizeResult({ recipe, uncertain: [] }).ok).toBe(true);
    });
  });

  it('reads an amount of 0 as no amount', () => {
    const recipe = firstRecipe();
    const [first, ...rest] = recipe.ingredients;
    if (!first) throw new Error('need an ingredient');
    const answer = {
      recipe: { ...recipe, ingredients: [{ ...first, amount: 0, unit: 'toTaste' }, ...rest] },
      uncertain: [],
    };

    const result = parseParallelizeResult(answer);

    if (!result.ok) throw new Error(result.error);
    expect(result.result.recipe.ingredients[0]).toMatchObject({ amount: null, unit: 'toTaste' });
  });

  it('refuses a passive step without a duration', () => {
    const recipe = firstRecipe();
    const passive = recipe.steps.find(step => step.attention === 'passive');
    if (!passive) throw new Error('need a passive step');
    const { durationSec: _dropped, ...untimed } = passive;
    const answer = {
      recipe: { ...recipe, steps: recipe.steps.map(step => (step === passive ? untimed : step)) },
      uncertain: [],
    };

    expect(parseParallelizeResult(answer)).toEqual({
      ok: false,
      error: expect.stringContaining(`passive step ${passive.id} has no duration`),
    });
  });

  it('names a timed step without a timer label after its own title', () => {
    const recipe = firstRecipe();
    const timed = recipe.steps.find(step => step.durationSec !== undefined);
    if (!timed) throw new Error('need a timed step');
    const { timerLabel: _dropped, ...unlabeled } = timed;
    const answer = {
      recipe: { ...recipe, steps: recipe.steps.map(step => (step === timed ? unlabeled : step)) },
      uncertain: [],
    };

    const result = parseParallelizeResult(answer);

    if (!result.ok) throw new Error(result.error);
    expect(result.result.recipe.steps.find(step => step.id === timed.id)?.timerLabel).toBe(
      timed.title,
    );
  });

  it('names the step in a refusal, so the retry knows what to fix', () => {
    const recipe = firstRecipe();
    const [first] = recipe.steps;
    if (!first) throw new Error('need a step');
    const answer = {
      recipe: { ...recipe, steps: [{ ...first, trackId: 'nowhere' }, ...recipe.steps.slice(1)] },
      uncertain: [],
    };

    expect(parseParallelizeResult(answer)).toEqual({
      ok: false,
      error: expect.stringContaining(`step ${first.id} is on unknown track nowhere`),
    });
  });

  it('on the last attempt keeps a passive step without a duration as an active step', () => {
    const recipe = firstRecipe();
    const passive = recipe.steps.find(step => step.attention === 'passive');
    if (!passive) throw new Error('need a passive step');
    const { durationSec: _dropped, timerLabel: _label, ...untimed } = passive;
    const answer = {
      recipe: { ...recipe, steps: recipe.steps.map(step => (step === passive ? untimed : step)) },
      uncertain: [],
    };

    const result = parseParallelizeResult(answer, { isLenient: true });

    if (!result.ok) throw new Error(result.error);
    expect(result.result.recipe.steps.find(step => step.id === passive.id)).toMatchObject({
      attention: 'active',
    });
    expect(result.result.uncertain).toEqual([]);
  });

  it('refuses an answer whose steps form a cycle', () => {
    const recipe = firstRecipe();
    const [first, second] = recipe.steps;
    if (!first || !second) throw new Error('need two steps');
    const broken = {
      ...recipe,
      steps: [
        { ...first, dependsOn: [second.id] },
        { ...second, dependsOn: [first.id] },
        ...recipe.steps.slice(2),
      ],
    };

    const result = parseParallelizeResult({ recipe: broken, uncertain: [] });

    expect(result).toEqual({ ok: false, error: expect.stringContaining('cycle') });
  });

  it('refuses a mark on a step that does not exist', () => {
    const result = parseParallelizeResult({
      recipe: firstRecipe(),
      uncertain: [{ stepId: 'nope', field: 'duration' }],
    });

    expect(result.ok).toBe(false);
  });

  it('refuses an answer missing the recipe', () => {
    expect(parseParallelizeResult({ uncertain: [] }).ok).toBe(false);
  });
});

describe('settleDoubts', () => {
  const withSteps = () => {
    const recipe = firstRecipe();
    const passive = recipe.steps.find(step => step.attention === 'passive' && step.durationSec);
    const active = recipe.steps.find(step => step.attention === 'active');
    if (!passive || !active) throw new Error('need a timed passive step and an active one');
    return { recipe, passive, active };
  };

  it('E7 · keeps a doubt about a timed step that runs by itself, its time already set', () => {
    const { recipe, passive } = withSteps();
    const result = settleDoubts({
      recipe,
      uncertain: [{ stepId: passive.id, field: 'duration', note: 'Залежить від плити' }],
    });

    expect(result.uncertain).toHaveLength(1);
    expect(result.recipe.steps.find(step => step.id === passive.id)?.durationSec).toBe(
      passive.durationSec,
    );
  });

  it('E7 · drops a doubt about the time of a hands-on step without a timer', () => {
    const { recipe, active } = withSteps();
    const untimed = { ...active, durationSec: undefined, timerLabel: undefined };
    const result = settleDoubts({
      recipe: { ...recipe, steps: recipe.steps.map(step => (step === active ? untimed : step)) },
      uncertain: [
        { stepId: active.id, field: 'duration' },
        { stepId: active.id, field: 'track' },
      ],
    });

    expect(result.uncertain).toEqual([{ stepId: active.id, field: 'track' }]);
  });

  it('E7 · a guessed timer on a hands-on step goes with its doubt', () => {
    const { recipe, active } = withSteps();
    const guessed = { ...active, durationSec: 180, timerLabel: 'цибуля' };
    const result = settleDoubts({
      recipe: { ...recipe, steps: recipe.steps.map(step => (step === active ? guessed : step)) },
      uncertain: [{ stepId: active.id, field: 'duration' }],
    });

    const step = result.recipe.steps.find(item => item.id === active.id);
    expect(step?.durationSec).toBeUndefined();
    expect(step?.timerLabel).toBeUndefined();
    expect(result.uncertain).toEqual([]);
  });

  it('E7 · never asks whether the cook may step away', () => {
    const { recipe, passive } = withSteps();
    const result = settleDoubts({
      recipe,
      uncertain: [
        { stepId: passive.id, field: 'attention' },
        { stepId: passive.id, field: 'track' },
      ],
    });

    expect(result.uncertain).toEqual([{ stepId: passive.id, field: 'track' }]);
  });

  it('parsing an answer settles the doubts as well', () => {
    const { recipe, active } = withSteps();
    const result = parseParallelizeResult({
      recipe,
      uncertain: [{ stepId: active.id, field: 'duration' }],
    });

    if (!result.ok) throw new Error(result.error);
    expect(result.result.uncertain).toEqual([]);
  });
});

describe('mockParallelize', () => {
  it('turns lines into a chain of steps with timers where minutes are named', () => {
    const { recipe, uncertain } = mockParallelize(
      {
        kind: 'text',
        locale: 'uk',
        text: 'Паста з томатами\n1. Поставити воду\n2. Варити пасту 9 хв\n3. Злити й змішати з соусом',
      },
      IDS,
    );

    expect(recipe.title).toBe('Паста з томатами');
    expect(recipe.steps.map(step => step.dependsOn)).toEqual([[], ['s1'], ['s2']]);
    expect(recipe.steps[1]).toMatchObject({ durationSec: 540, attention: 'passive' });
    expect(recipe.steps[0]).toMatchObject({ attention: 'active', title: 'Поставити воду' });
    expect(validateRecipe(recipe)).toEqual([]);
    expect(uncertain).toContainEqual({ stepId: 's2', field: 'duration' });
    expect(parseParallelizeResult({ recipe, uncertain }).ok).toBe(true);
  });

  it('keeps a given title and uses every line as a step', () => {
    const { recipe } = mockParallelize(
      { kind: 'text', locale: 'en', title: 'Eggs', text: 'Boil water\nCook eggs 8 min' },
      IDS,
    );

    expect(recipe.title).toBe('Eggs');
    expect(recipe.steps).toHaveLength(2);
    expect(recipe.tracks[0]?.label).toBe('Main');
  });

  it('keeps a structured recipe and takes the ids the server gives', () => {
    const input = firstRecipe();

    const { recipe } = mockParallelize({ kind: 'recipe', recipe: input }, IDS);

    expect(recipe).toEqual({ ...input, id: 'r-new', authorId: 'u1' });
  });
});
