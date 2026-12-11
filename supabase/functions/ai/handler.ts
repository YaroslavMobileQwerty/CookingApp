import {
  AI_ERROR_STATUS,
  type AiErrorCode,
  type AiModelAction,
  aiRequestSchema,
} from '~/domain/ai/contract';
import { type PdfRecipe, usablePdfText } from '~/domain/ai/importPdf';
import { type PdfJobPushKind, pdfJobPushKind, type PdfJobResult } from '~/domain/ai/pdfJob';
import type { ParallelizeResult } from '~/domain/ai/parallelize';
import type { RecognizeCandidate } from '~/domain/ai/recognize';
import type { TranslateRequest } from '~/domain/ai/translate';
import type { RecipeTranslation } from '~/domain/recipe/translation';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';

import { runGenerate } from './generate';
import { runSplitPdf } from './importPdf';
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
  // E1 «З PDF-файлу»: reading a file and finding its recipes is an import; each recipe laid out
  // spends `create` (decision 11.12.2026, «припущення»).
  pdf_read: 'import',
  pdf_layout: 'create',
};

// How a background job ended, as written to its row.
export type JobEnd =
  { status: 'done'; result: PdfJobResult } | { status: 'failed'; error: AiErrorCode };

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
  // E1 «З PDF»: the text of a base64 PDF; throws when the file cannot be read.
  pdfText: (base64: string) => Promise<string>;
  // E1 «З PDF-файлу» in the background (decision 11.12.2026): a row of `ai_jobs` for the user, its
  // end, the push about it, and work that goes on after the reply (`EdgeRuntime.waitUntil`).
  createJob: (userId: string) => Promise<string>;
  finishJob: (jobId: string, end: JobEnd) => Promise<void>;
  notifyJob: (userId: string, jobId: string, kind: PdfJobPushKind) => Promise<void>;
  background: (work: Promise<unknown>) => void;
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

const readPdf = async (base64: string, deps: AiDeps): Promise<string | null> => {
  try {
    return usablePdfText(await deps.pdfText(base64));
  } catch (error) {
    deps.logError('ai.pdf_read could not read the file', error);
    return null;
  }
};

type Refusal = { reason: 'subscription_required' | 'limit_reached' | 'cancelled'; limit?: number };

// One action of a bucket: the device first, so a refusal there spends nothing on the account.
const takeAction = async (
  userId: string,
  bucket: AiBucket,
  device: string | null,
  deps: AiDeps,
): Promise<Refusal | null> => {
  if (device) {
    const onDevice = await deps.consumeDevice(device, bucket);
    if (!onDevice.allowed) return { reason: 'limit_reached', limit: onDevice.limit };
  }
  const allowance = await deps.consume(userId, bucket);
  if (allowance.allowed) return null;
  if (device) await deps.releaseDevice(device, bucket);
  return { reason: allowance.reason, limit: allowance.limit };
};

const giveBack = async (userId: string, bucket: AiBucket, device: string | null, deps: AiDeps) => {
  await deps.release(userId, bucket);
  if (device) await deps.releaseDevice(device, bucket);
};

const failureOf = (error: unknown): AiErrorCode =>
  error instanceof InvalidAnswerError ? 'invalid_answer' : 'unavailable';

interface PdfJobContext {
  userId: string;
  device: string | null;
  provider: ModelProvider;
  deps: AiDeps;
}

// The recipes laid out side by side; each has spent its `create` action already, and one that
// fails gives it back.
const layOutAll = async (
  recipes: readonly PdfRecipe[],
  locale: RecipeLocale,
  limited: number,
  { userId, device, provider, deps }: PdfJobContext,
): Promise<JobEnd> => {
  const settled = await Promise.allSettled(
    recipes.map(recipe =>
      runParallelize({ kind: 'text', locale, ...recipe }, provider, {
        recipeId: deps.newId(),
        authorId: userId,
      }),
    ),
  );
  const done: ParallelizeResult[] = [];
  let lastError: unknown = null;
  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') {
      done.push(outcome.value);
    } else {
      lastError = outcome.reason;
      deps.logError(`ai.pdf_layout provider ${provider.id} failed`, outcome.reason);
      await giveBack(userId, 'create', device, deps);
    }
  }
  if (done.length === 0) return { status: 'failed', error: failureOf(lastError) };
  return {
    status: 'done',
    result: { stage: 'laid_out', recipes: done, failed: recipes.length - done.length, limited },
  };
};

// The end goes to the row and to the person's devices. Neither may throw out of the background.
const endJob = async (jobId: string, end: JobEnd, { userId, deps }: PdfJobContext) => {
  try {
    await deps.finishJob(jobId, end);
  } catch (error) {
    deps.logError('ai.pdf job could not be written', error);
    return;
  }
  await deps.notifyJob(userId, jobId, pdfJobPushKind(end)).catch((error: unknown) => {
    deps.logError('ai.pdf job push failed', error);
  });
};

// Reads the file's recipes. One recipe is laid out at once, as the app did before; several wait
// for the person's ticks. The `import` action is taken before the reply.
const readInBackground = async (
  jobId: string,
  text: string,
  locale: RecipeLocale,
  context: PdfJobContext,
) => {
  const { userId, device, provider, deps } = context;
  let end: JobEnd;
  try {
    const recipes = await runSplitPdf(text, locale, provider);
    const [only] = recipes;
    if (!only) {
      // No recipe in the text: nothing is spent.
      await giveBack(userId, 'import', device, deps);
      end = { status: 'failed', error: 'no_text' };
    } else if (recipes.length > 1) {
      end = { status: 'done', result: { stage: 'found', recipes } };
    } else if (await takeAction(userId, 'create', device, deps)) {
      // No `create` left: the person sees the recipe and may try «Додати» later.
      end = { status: 'done', result: { stage: 'found', recipes } };
    } else {
      end = await layOutAll([only], locale, 0, context);
    }
  } catch (error) {
    deps.logError(`ai.pdf_read provider ${provider.id} failed`, error);
    await giveBack(userId, 'import', device, deps);
    end = { status: 'failed', error: failureOf(error) };
  }
  await endJob(jobId, end, context);
};

// A job row, or the actions taken for it given back when the row cannot be made.
const openJob = async (
  userId: string,
  taken: { bucket: AiBucket; count: number },
  device: string | null,
  deps: AiDeps,
): Promise<string | null> => {
  try {
    return await deps.createJob(userId);
  } catch (error) {
    deps.logError('ai.pdf job could not be created', error);
    for (let index = 0; index < taken.count; index += 1) {
      await giveBack(userId, taken.bucket, device, deps);
    }
    return null;
  }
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

  // A file with no text is refused before anything is spent.
  const pdfText = data.action === 'pdf_read' ? await readPdf(data.input.pdf, deps) : null;
  if (data.action === 'pdf_read' && !pdfText) return fail('no_text');

  const provider = await deps.provider();
  if (!provider) return fail('unavailable');

  const device = installId && UUID.test(installId) ? installId : null;
  const context: PdfJobContext = { userId, device, provider, deps };

  // E1 «З PDF-файлу»: the app gets a job id at once; the work goes on after the reply.
  if (data.action === 'pdf_read') {
    const refusal = await takeAction(userId, 'import', device, deps);
    if (refusal) return fail(refusal.reason, refusal.limit);
    const jobId = await openJob(userId, { bucket: 'import', count: 1 }, device, deps);
    if (!jobId) return fail('unavailable');
    deps.background(readInBackground(jobId, pdfText ?? '', data.input.locale, context));
    return { status: 202, body: { jobId } };
  }
  if (data.action === 'pdf_layout') {
    // As many of the ticked recipes as the day's limit allows; the rest are `limited`.
    const { recipes, locale } = data.input;
    let allowed = 0;
    let refusal: Refusal | null = null;
    for (let index = 0; index < recipes.length; index += 1) {
      refusal = await takeAction(userId, 'create', device, deps);
      if (refusal) break;
      allowed += 1;
    }
    if (allowed === 0) return fail(refusal?.reason ?? 'unavailable', refusal?.limit);
    const jobId = await openJob(userId, { bucket: 'create', count: allowed }, device, deps);
    if (!jobId) return fail('unavailable');
    const limited = recipes.length - allowed;
    deps.background(
      layOutAll(recipes.slice(0, allowed), locale, limited, context).then(end =>
        endJob(jobId, end, context),
      ),
    );
    return { status: 202, body: { jobId } };
  }

  const candidates = data.action === 'recognize' ? await deps.catalogue(data.input.locale) : [];
  if (data.action === 'recognize' && candidates.length === 0) {
    deps.logError('ai.recognize has no catalogue to match against');
    return fail('unavailable');
  }

  const bucket = ACTION_BUCKET[data.action];
  // The device first: a refusal there spends nothing on the account.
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
