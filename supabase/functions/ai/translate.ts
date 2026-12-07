import { z } from 'zod';

import {
  parseTranslateResult,
  type TranslateRequest,
  translateResultSchema,
} from '~/domain/ai/translate';
import type { RecipeTranslation } from '~/domain/recipe/translation';

import { InvalidAnswerError } from './parallelize';
import type { ModelProvider } from './provider';

// D1 «Перекласти» on the server: the words of a recipe in another release language, keyed by the
// recipe's ids. The answer passes the same check as the recipe-base pipeline (every word covered,
// no number changed); one retry, then `InvalidAnswerError`.

const ATTEMPTS = 2;

export const TRANSLATE_SYSTEM = [
  'You translate a home-cooking recipe into another language.',
  'Answer with JSON that matches the given schema exactly, and nothing else.',
  '- Translate only the words: title, description, ingredient names and groups, track labels,',
  '  step titles and texts, timer, ring and action labels, reminders.',
  '- Key every entry by the id it has in the recipe; cover every ingredient, track and step.',
  '- Keep every number in a step text exactly as it is.',
  '- Use the usual product names of the target language, not word-for-word ones.',
].join('\n');

const describe = (input: TranslateRequest): string =>
  [
    `Translate from ${input.recipe.locale} into ${input.target}.`,
    `Set recipeId to ${input.recipe.id} and locale to ${input.target}.`,
    'The recipe as JSON:',
    JSON.stringify(input.recipe),
  ].join('\n');

export const translateAnswerSchema = (): Record<string, unknown> =>
  z.toJSONSchema(translateResultSchema) as Record<string, unknown>;

export const runTranslate = async (
  input: TranslateRequest,
  provider: ModelProvider,
): Promise<RecipeTranslation> => {
  const task = {
    name: 'translate' as const,
    system: TRANSLATE_SYSTEM,
    prompt: describe(input),
    schema: translateAnswerSchema(),
    input,
  };
  let lastError = 'no answer';
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const parsed = parseTranslateResult(await provider.generateJson(task), input);
    if (parsed.ok) return parsed.translation;
    lastError = parsed.error;
  }
  throw new InvalidAnswerError(lastError);
};
