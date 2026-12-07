import type { GenerateRequest } from '~/domain/ai/generate';
import {
  type ParallelizeResult,
  parallelizeResultSchema,
  parseParallelizeResult,
} from '~/domain/ai/parallelize';

import { answerOrCutOff, askAgain, CUT_OFF, InvalidAnswerError, PLAN_RULES } from './parallelize';
import type { ModelProvider } from './provider';
import { answerSchema } from './answerSchema';

// E6 · AI-генерація on the server: a request in, a new recipe on tracks out, with the places the
// model is unsure about. Checked like the parallelizer's answer; one retry, then
// `InvalidAnswerError`.

const ATTEMPTS = 2;

export const GENERATE_SYSTEM = [
  'You write a new home-cooking recipe from a short request and lay it out as a plan for cooking',
  'several things at once.',
  '- Use the requested products where they fit; you may add common pantry items.',
  '- Respect every dietary rule, allergen and avoided product exactly; never include them.',
  '- Use only the listed equipment when a list is given, and no more burners than allowed.',
  '- `quick` means ready in 30 minutes or less; `forOne` and `forFour` set the servings;',
  '  `ukrainian`, `italian`, `asian` set the cuisine.',
  '- Give every ingredient an amount and unit for the servings.',
  ...PLAN_RULES,
].join('\n');

const describe = (input: GenerateRequest): string =>
  [
    `Recipe language: ${input.locale}.`,
    input.prompt.trim() ? `Request: ${input.prompt.trim()}` : 'No request text.',
    input.products.length > 0 ? `Products: ${input.products.join(', ')}` : 'No products given.',
    input.chips.length > 0 ? `Options: ${input.chips.join(', ')}` : 'No options.',
    input.tastes
      ? `Respect: ${JSON.stringify(input.tastes)}`
      : 'The user asked not to apply their tastes.',
  ].join('\n');

export const generateAnswerSchema = (): Record<string, unknown> =>
  answerSchema(parallelizeResultSchema);

export const runGenerate = async (
  input: GenerateRequest,
  provider: ModelProvider,
  ids: { recipeId: string; authorId: string },
): Promise<ParallelizeResult> => {
  const task = {
    name: 'generate' as const,
    system: GENERATE_SYSTEM,
    prompt: describe(input),
    schema: generateAnswerSchema(),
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
      // The model never decides who owns the recipe, where it came from or who sees it.
      return {
        recipe: {
          ...parsed.result.recipe,
          id: ids.recipeId,
          authorId: ids.authorId,
          locale: input.locale,
          visibility: 'private',
          source: { type: 'ai' },
        },
        uncertain: parsed.result.uncertain,
      };
    }
    lastError = parsed.error;
  }
  throw new InvalidAnswerError(lastError);
};
