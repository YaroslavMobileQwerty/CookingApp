import { z } from 'zod';

import {
  parseRecognizeResult,
  type RecognizeCandidate,
  type RecognizeRequest,
  type RecognizeResult,
  recognizeResultSchema,
} from '~/domain/ai/recognize';

import { InvalidAnswerError } from './parallelize';
import type { ModelProvider, RecognizeTask } from './provider';

// C4 · Фото продуктів on the server: the photo and the catalogue go to the model, the ids of the
// catalogue products it sees come back. Ids outside the catalogue are dropped; an answer outside
// the schema is asked again once, then `InvalidAnswerError`.

const ATTEMPTS = 2;

export const RECOGNIZE_SYSTEM = [
  'You look at a photo of food at home (a fridge, a shelf, a table) and list the products on it.',
  'Answer with JSON that matches the given schema exactly, and nothing else.',
  '- Choose only from the catalogue below and answer with its ids, never with names.',
  '- List a product only when you can see it; when unsure, leave it out.',
  '- A packaged product counts when its label or shape makes it clear.',
  '- Not food, or nothing recognisable: answer with an empty list.',
].join('\n');

const describe = (candidates: readonly RecognizeCandidate[]): string =>
  [
    'Catalogue (id: name):',
    ...candidates.map(candidate => `${candidate.id}: ${candidate.name}`),
  ].join('\n');

export const recognizeAnswerSchema = (): Record<string, unknown> =>
  z.toJSONSchema(recognizeResultSchema) as Record<string, unknown>;

export const runRecognize = async (
  input: RecognizeRequest,
  candidates: readonly RecognizeCandidate[],
  provider: ModelProvider,
): Promise<RecognizeResult> => {
  const task: RecognizeTask = {
    name: 'recognize',
    system: RECOGNIZE_SYSTEM,
    prompt: describe(candidates),
    schema: recognizeAnswerSchema(),
    images: [input.image],
    input: { candidates: [...candidates] },
  };
  const known = new Set(candidates.map(candidate => candidate.id));
  let lastError = 'no answer';
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const parsed = parseRecognizeResult(await provider.generateJson(task), known);
    if (parsed.ok) return parsed.result;
    lastError = parsed.error;
  }
  throw new InvalidAnswerError(lastError);
};
