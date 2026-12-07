import {
  AI_ERROR_STATUS,
  type AiErrorCode,
  type AiModelAction,
  aiRequestSchema,
} from '~/domain/ai/contract';
import type { RecognizeCandidate } from '~/domain/ai/recognize';
import type { TranslateRequest } from '~/domain/ai/translate';
import type { RecipeTranslation } from '~/domain/recipe/translation';
import type { Recipe } from '~/domain/recipe/types';

import { runGenerate } from './generate';
import { InvalidAnswerError, runParallelize } from './parallelize';
import type { ModelProvider } from './provider';
import { runRecognize } from './recognize';
import { runTranslate } from './translate';

// The `ai` edge function without Deno: everything it does, given its dependencies, so it is
// tested in jest. `index.ts` wires the real ones.

export type AiBucket = 'import' | 'create';

// Which daily limit each action spends (docs/05-open-questions.md, question 6).
// Generation, laying out on tracks and translation share the `create` limit (50 a day); product
// photos share `import` (20 a day) with import by link.
export const ACTION_BUCKET: Record<AiModelAction, AiBucket> = {
  parallelize: 'create',
  generate: 'create',
  translate: 'create',
  recognize: 'import',
};

export type ConsumeAnswer =
  | { allowed: true; limit: number; remaining: number }
  | {
      allowed: false;
      reason: 'subscription_required' | 'limit_reached' | 'cancelled';
      limit?: number;
    };

// The per-device counter (plan 5.5): one installation may not spend more than this a day, whatever
// account it runs as.
export type DeviceAnswer = { allowed: true } | { allowed: false; limit: number };

// A recipe the server has, read as the user (its row level security decides), with the time it
// last changed; a translation is current when it is not older than that.
export interface ServerRecipe {
  recipe: Recipe;
  updatedAt: string;
}

export interface StoredTranslation {
  translation: RecipeTranslation;
  updatedAt: string;
}

export interface AiDeps {
  // The user id behind a session token, or null when the token is not valid.
  userFromToken: (token: string) => Promise<string | null>;
  provider: () => Promise<ModelProvider | null>;
  consume: (userId: string, bucket: AiBucket) => Promise<ConsumeAnswer>;
  // The same for a generation with the app's id: «cancelled» if the app has cancelled it.
  consumeRequest: (userId: string, bucket: AiBucket, requestId: string) => Promise<ConsumeAnswer>;
  release: (userId: string, bucket: AiBucket) => Promise<void>;
  // E6 «Скасувати» (Т61): gives the request's action back, within the daily cap.
  refund: (userId: string, requestId: string) => Promise<{ refunded: boolean }>;
  // D1 «Перекласти» (Т62): the recipe as the user may read it, and the translation kept for it.
  serverRecipe: (token: string, recipeId: string) => Promise<ServerRecipe | null>;
  storedTranslation: (recipeId: string, locale: string) => Promise<StoredTranslation | null>;
  saveTranslation: (translation: RecipeTranslation) => Promise<void>;
  // C4: the catalogue the model picks from, named in the photo's language where it can be.
  catalogue: (locale: string) => Promise<RecognizeCandidate[]>;
  // Plan 5.5: the day's counter of the installation the request came from.
  consumeDevice: (installId: string, bucket: AiBucket) => Promise<DeviceAnswer>;
  releaseDevice: (installId: string, bucket: AiBucket) => Promise<void>;
  newId: () => string;
  logError: (message: string, error?: unknown) => void;
}

export interface AiReply {
  status: number;
  body: unknown;
}

const fail = (error: AiErrorCode, limit?: number): AiReply => ({
  status: AI_ERROR_STATUS[error],
  body: limit === undefined ? { error } : { error, limit },
});

const bearer = (authorization: string | null): string | null => {
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  return match?.[1] ?? null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A translation of a recipe the server has: the server's copy is translated, never the words the
// app sent, so nobody can put their own text under someone's recipe. A current one costs nothing.
const translateKept = async (
  input: TranslateRequest,
  token: string,
  deps: AiDeps,
): Promise<{ input: TranslateRequest; kept?: RecipeTranslation } | null> => {
  if (!UUID.test(input.recipe.id)) return null;
  const server = await deps.serverRecipe(token, input.recipe.id);
  if (!server || server.recipe.locale === input.target) return null;
  const stored = await deps.storedTranslation(server.recipe.id, input.target);
  const isCurrent = stored !== null && Date.parse(stored.updatedAt) >= Date.parse(server.updatedAt);
  return {
    input: { recipe: server.recipe, target: input.target },
    ...(isCurrent ? { kept: stored.translation } : {}),
  };
};

// `installId` is the app's `x-install-id` header: a random id kept on the device. It is the app's
// word, so the device limit is a coarse brake, not a security boundary (attestation is
// docs/owner-questions.md). Without a valid one only the account limit applies.
export const handleAiRequest = async (
  authorization: string | null,
  body: unknown,
  deps: AiDeps,
  installId: string | null = null,
): Promise<AiReply> => {
  const token = bearer(authorization);
  const userId = token ? await deps.userFromToken(token) : null;
  if (!userId) return fail('unauthorized');

  const request = aiRequestSchema.safeParse(body);
  if (!request.success) return fail('bad_request');
  const data = request.data;

  if (data.action === 'cancel') {
    const { refunded } = await deps.refund(userId, data.input.requestId);
    return { status: 200, body: { refunded } };
  }

  const server =
    data.action === 'translate' && token ? await translateKept(data.input, token, deps) : null;
  if (server?.kept) return { status: 200, body: { translation: server.kept } };

  const provider = await deps.provider();
  if (!provider) return fail('unavailable');

  const candidates = data.action === 'recognize' ? await deps.catalogue(data.input.locale) : [];
  if (data.action === 'recognize' && candidates.length === 0) {
    deps.logError('ai.recognize has no catalogue to match against');
    return fail('unavailable');
  }

  const bucket = ACTION_BUCKET[data.action];
  // The device first: a refusal there spends nothing on the account.
  const device = installId && UUID.test(installId) ? installId : null;
  if (device) {
    const onDevice = await deps.consumeDevice(device, bucket);
    if (!onDevice.allowed) return fail('limit_reached', onDevice.limit);
  }
  const releaseDevice = async () => {
    if (device) await deps.releaseDevice(device, bucket);
  };

  const allowance =
    data.action === 'generate' && data.requestId
      ? await deps.consumeRequest(userId, bucket, data.requestId)
      : await deps.consume(userId, bucket);
  if (!allowance.allowed) {
    await releaseDevice();
    return fail(allowance.reason, allowance.limit);
  }

  try {
    const { remaining } = allowance;
    const ids = () => ({ recipeId: deps.newId(), authorId: userId });
    switch (data.action) {
      case 'parallelize': {
        const result = await runParallelize(data.input, provider, ids());
        return { status: 200, body: { result, remaining } };
      }
      case 'generate': {
        const result = await runGenerate(data.input, provider, ids());
        return { status: 200, body: { result, remaining } };
      }
      case 'translate': {
        const translation = await runTranslate(server?.input ?? data.input, provider);
        if (server) {
          // The reader has the translation either way; keeping it is only a saving.
          await deps.saveTranslation(translation).catch((error: unknown) => {
            deps.logError('ai.translate could not keep the translation', error);
          });
        }
        return { status: 200, body: { translation, remaining } };
      }
      case 'recognize': {
        const { productIds } = await runRecognize(data.input, candidates, provider);
        return { status: 200, body: { productIds, remaining } };
      }
    }
  } catch (error) {
    await deps.release(userId, bucket);
    await releaseDevice();
    if (error instanceof InvalidAnswerError) {
      deps.logError(`ai.${data.action} invalid answer from ${provider.id}`, error);
      return fail('invalid_answer');
    }
    deps.logError(`ai.${data.action} provider ${provider.id} failed`, error);
    return fail('unavailable');
  }
};
