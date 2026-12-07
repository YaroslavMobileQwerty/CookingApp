import { z } from 'zod';

import {
  type ParallelizeRequest,
  type ParallelizeResult,
  parallelizeResultSchema,
  parseParallelizeResult,
} from '~/domain/ai/parallelize';

import type { ModelProvider } from './provider';

// The parallelizer (docs/02-architecture.md, «AI-функції на сервері»): a linear recipe in, a
// recipe on tracks out, with the places the model is unsure about. The answer is checked against
// the recipe schema and the graph rules; one retry, then `InvalidAnswerError`.

export class InvalidAnswerError extends Error {}

const ATTEMPTS = 2;

// How a plan on tracks is written; shared with generation (`generate.ts`).
export const PLAN_RULES = [
  'Answer with JSON that matches the given schema exactly, and nothing else.',
  'Rules:',
  '- A track is one piece of cookware or one work zone (pot, pan, oven, board, bowl, kettle,',
  '  grill, multicooker, other). Give it a short label in the recipe language.',
  '- Each step is one action on one track. `dependsOn` lists the steps that must be finished',
  '  first; leave it empty when a step can start at once. Never create a cycle.',
  '- A step that runs by itself (boiling, baking, resting) is `passive` and must have',
  '  `durationSec` (whole seconds; for a range like 5–10 minutes take the shorter time) and a',
  '  short `timerLabel` naming what is cooking. When the source gives no time, estimate it and',
  '  add an `uncertain` mark for `duration`. A step that needs hands is `active`.',
  '- Write all text in the recipe language.',
  '- Add an `uncertain` mark for every duration, dependency, attention, track or process you',
  '  guessed rather than read from the source, with a short note in the recipe language.',
];

// The second try tells the model why its first answer was refused; asking the same way again
// mostly brings the same mistake back.
export const askAgain = (prompt: string, refusal: string): string =>
  `${prompt}\n\nYour previous answer was refused: ${refusal}. Answer again with this fixed.`;

export const PARALLELIZE_SYSTEM = [
  'You turn a cooking recipe into a plan for cooking several things at once.',
  ...PLAN_RULES,
  '- Keep every ingredient, amount and instruction of the source; do not invent new ones.',
  '- An ingredient without an amount (to taste) keeps `amount: null`, never 0.',
].join('\n');

const describe = (input: ParallelizeRequest): string =>
  input.kind === 'text'
    ? [
        `Recipe language: ${input.locale}.`,
        input.title ? `Title: ${input.title}` : 'Take the title from the text.',
        'Recipe text:',
        input.text,
      ].join('\n')
    : [
        `Recipe language: ${input.recipe.locale}.`,
        'The recipe as JSON; keep its ids, ingredients and text, lay its steps out on tracks:',
        JSON.stringify(input.recipe),
        ...(input.servingsUnknown
          ? [
              'The source does not say how many servings it makes: estimate them from the',
              'ingredient amounts and put that whole number in `servings`.',
            ]
          : []),
      ].join('\n');

// The JSON schema the provider is held to, built from the same zod schema the answer is parsed
// with.
export const parallelizeAnswerSchema = (): Record<string, unknown> =>
  z.toJSONSchema(parallelizeResultSchema) as Record<string, unknown>;

export const runParallelize = async (
  input: ParallelizeRequest,
  provider: ModelProvider,
  ids: { recipeId: string; authorId: string },
): Promise<ParallelizeResult> => {
  const task = {
    name: 'parallelize' as const,
    system: PARALLELIZE_SYSTEM,
    prompt: describe(input),
    schema: parallelizeAnswerSchema(),
    input,
    ids,
  };
  let lastError = 'no answer';
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const prompt = attempt === 0 ? task.prompt : askAgain(task.prompt, lastError);
    const parsed = parseParallelizeResult(await provider.generateJson({ ...task, prompt }));
    if (parsed.ok) {
      // The model never decides who owns the recipe or where it came from.
      const source = input.kind === 'recipe' ? input.recipe.source : { type: 'manual' as const };
      return {
        recipe: { ...parsed.result.recipe, id: ids.recipeId, authorId: ids.authorId, source },
        uncertain: parsed.result.uncertain,
      };
    }
    lastError = parsed.error;
  }
  throw new InvalidAnswerError(lastError);
};
