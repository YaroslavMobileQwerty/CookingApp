import {
  type ParallelizeRequest,
  type ParallelizeResult,
  parallelizeResultSchema,
  parseParallelizeResult,
} from '~/domain/ai/parallelize';

import type { ModelProvider } from './provider';
import { AnswerCutOffError } from './remoteModels';
import { answerSchema } from './answerSchema';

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
  '  add an `uncertain` mark for `duration`. Preheating an oven and bringing water to a boil',
  '  are passive steps too. Every step with `durationSec` needs a `timerLabel`. A step that',
  '  needs hands is `active`.',
  '- Heating a pan or oil for a few minutes depends on the step that gets the food ready for',
  '  it, so the pan is hot just when the food goes in and never stands hot while other work',
  '  goes on. An oven may preheat from the start.',
  '- A short `timerLabel` names the food, not the action: «бульйон», «картопля», «духовка».',
  '- Write all text in the recipe language.',
  '- Add an `uncertain` mark for every duration, dependency, track or process you',
  '  guessed rather than read from the source, with a short note in the recipe language.',
  '- A `duration` mark belongs only to a passive step, together with your estimated',
  '  `durationSec`. A step that needs hands (cutting, mixing, serving) gets no `durationSec`',
  '  unless the source states a time, and never a `duration` mark.',
];

export const CUT_OFF = Symbol('cut off');

// A cut-off answer is retried like a refused one; every other call error stops the task.
export const answerOrCutOff = async (
  provider: ModelProvider,
  task: Parameters<ModelProvider['generateJson']>[0],
): Promise<unknown> => {
  try {
    return await provider.generateJson(task);
  } catch (error) {
    if (error instanceof AnswerCutOffError) return CUT_OFF;
    throw error;
  }
};

// The second try tells the model why its first answer was refused; asking the same way again
// mostly brings the same mistake back.
export const askAgain = (prompt: string, refusal: string): string =>
  `${prompt}\n\nYour previous answer was refused: ${refusal}. Answer again with this fixed.`;

export const PARALLELIZE_SYSTEM = [
  'You turn a cooking recipe into a plan for cooking several things at once.',
  ...PLAN_RULES,
  '- Keep every ingredient, amount and instruction of the source; do not invent new ones.',
  '- Every instruction of the source becomes a step, the last one too (serving, garnish).',
  '  Keep the text of each step as the source has it, with every doneness cue («доки сік не',
  '  стане прозорим»); do not shorten it.',
  '- Keep each ingredient name as the source writes it, with its alternatives and notes',
  '  («Білий хліб або батон», «Часник, зубчики»).',
  "- A time the source gives for a step («(10 хв)», «10 minutes») is that step's",
  '  `durationSec`, read rather than guessed, so it gets no `uncertain` mark.',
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
  answerSchema(parallelizeResultSchema);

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
    const answer = await answerOrCutOff(provider, { ...task, prompt });
    if (answer === CUT_OFF) {
      lastError = 'the answer was cut off at the length limit; keep it short';
      continue;
    }
    const parsed = parseParallelizeResult(answer, { isLenient: attempt === ATTEMPTS - 1 });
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
