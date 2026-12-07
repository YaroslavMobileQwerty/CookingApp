import type { GenerateRequest } from '~/domain/ai/generate';
import { mockGenerate } from '~/domain/ai/mockGenerate';
import { mockParallelize } from '~/domain/ai/mockParallelize';
import type { ParallelizeRequest } from '~/domain/ai/parallelize';
import { mockRecognize, type RecognizeCandidate } from '~/domain/ai/recognize';
import type { TranslateRequest } from '~/domain/ai/translate';
import { copyTranslation } from '~/domain/recipe/translation';

import { createModelProvider, type ModelProvider, type ModelTask } from './model';
import type { RemoteDeps } from './remoteModels';

export type { ModelProvider } from './model';

// The tasks of the `ai` function and the stand-in's answers to them. Which model answers is
// decided in `model.ts`.

export interface ParallelizeTask extends ModelTask {
  name: 'parallelize';
  input: ParallelizeRequest;
  ids: { recipeId: string; authorId: string };
}

export interface GenerateTask extends ModelTask {
  name: 'generate';
  input: GenerateRequest;
  ids: { recipeId: string; authorId: string };
}

export interface TranslateTask extends ModelTask {
  name: 'translate';
  input: TranslateRequest;
}

export interface RecognizeTask extends ModelTask {
  name: 'recognize';
  input: { candidates: RecognizeCandidate[] };
}

export type AiTask = ParallelizeTask | GenerateTask | TranslateTask | RecognizeTask;

const mockAnswer = (task: ModelTask): unknown => {
  const aiTask = task as AiTask;
  switch (aiTask.name) {
    case 'parallelize':
      return mockParallelize(aiTask.input, aiTask.ids);
    case 'generate':
      return mockGenerate(aiTask.input, aiTask.ids);
    case 'translate':
      return copyTranslation(aiTask.input.recipe, aiTask.input.target);
    case 'recognize':
      return mockRecognize(aiTask.input.candidates.map(candidate => candidate.id));
  }
};

export const createProvider = (name: string, remote?: RemoteDeps): ModelProvider | null =>
  createModelProvider(name, mockAnswer, remote);
