import { mockParallelize } from '~/domain/ai/mockParallelize';
import { parseRecipe } from '~/domain/recipe/schema';
import type { Recipe } from '~/domain/recipe/types';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

import type { ModelProvider, ModelTask } from '../model';
import { runParallelize } from '../parallelize';
import { AnswerCutOffError } from '../remoteModels';

const recipe = (): Recipe => {
  const parsed = parseRecipe(REFERENCE_RECIPES[0]);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.recipe;
};

describe('runParallelize retry', () => {
  it('tells the model why its first answer was refused', async () => {
    const source = recipe();
    const good = mockParallelize(
      { kind: 'recipe', recipe: source },
      { recipeId: source.id, authorId: source.authorId },
    );
    const tasks: ModelTask[] = [];
    const answers: unknown[] = [];
    const provider: ModelProvider = {
      id: 'scripted',
      generateJson: async task => {
        tasks.push(task);
        return answers[tasks.length - 1];
      },
    };
    answers.push(
      {
        uncertain: [],
        recipe: {
          ...good.recipe,
          steps: good.recipe.steps.map(step =>
            step.attention === 'passive' ? { ...step, durationSec: undefined } : step,
          ),
        },
      },
      good,
    );

    await runParallelize({ kind: 'recipe', recipe: source }, provider, {
      recipeId: source.id,
      authorId: source.authorId,
    });

    expect(tasks).toHaveLength(2);
    expect(tasks[0]!.prompt).not.toContain('refused');
    expect(tasks[1]!.prompt).toMatch(
      /previous answer was refused: passive step .+ has no duration/,
    );
  });

  it('asks again when the answer was cut off at the length limit', async () => {
    const source = recipe();
    const good = mockParallelize(
      { kind: 'recipe', recipe: source },
      { recipeId: source.id, authorId: source.authorId },
    );
    const tasks: ModelTask[] = [];
    const provider: ModelProvider = {
      id: 'scripted',
      generateJson: async task => {
        tasks.push(task);
        if (tasks.length === 1) throw new AnswerCutOffError('gemini: answer cut off');
        return good;
      },
    };

    const result = await runParallelize({ kind: 'recipe', recipe: source }, provider, {
      recipeId: source.id,
      authorId: source.authorId,
    });

    expect(tasks).toHaveLength(2);
    expect(tasks[1]!.prompt).toMatch(/refused: the answer was cut off/);
    expect(result.recipe.steps).toHaveLength(good.recipe.steps.length);
  });
});
