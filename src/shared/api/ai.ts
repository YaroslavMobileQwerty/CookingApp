import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import type { z } from 'zod';

import {
  type AiErrorCode,
  aiErrorBodySchema,
  type AiJobReply,
  aiJobReplySchema,
  type AiRequest,
  cancelReplySchema,
  type GenerateReply,
  generateReplySchema,
  type ParallelizeReply,
  parallelizeReplySchema,
  type RecognizeReply,
  recognizeReplySchema,
  type TranslateReply,
  translateReplySchema,
} from '~/domain/ai/contract';
import type { GenerateRequest } from '~/domain/ai/generate';
import type { ImportPdfRequest, PdfLayoutRequest } from '~/domain/ai/importPdf';
import { type AiJob, aiJobRowSchema, jobFromRow, type PdfJobResult } from '~/domain/ai/pdfJob';
import { mockGenerate } from '~/domain/ai/mockGenerate';
import { mockParallelize } from '~/domain/ai/mockParallelize';
import type { ParallelizeRequest } from '~/domain/ai/parallelize';
import { mockRecognize, type RecognizeRequest } from '~/domain/ai/recognize';
import type { TranslateRequest } from '~/domain/ai/translate';
import { copyTranslation } from '~/domain/recipe/translation';
import { getConfig } from '~/shared/config/environment';
import { getAppCheckToken } from '~/shared/services/appCheck';
import { reportError } from '~/shared/services/crashReporting';
import { installId } from '~/shared/services/ids';

import { getSupabase } from './client';
import { listProducts } from './products';

// The app side of the `ai` edge function (docs/02-architecture.md, «AI-функції на сервері»).
// Answers are parsed with the same schemas the server checks them with; anything else is
// `invalid_answer`. A failure is an `AiError` with a code the screen maps to its state: the
// paywall, the limit, offline, or a retry.

// `offline` is the app's own code: the request did not reach the server. `cancelled`: the user
// stopped waiting (E6 «Скасувати»).
export type AiFailure = AiErrorCode | 'offline' | 'cancelled';

export class AiError extends Error {
  readonly code: AiFailure;
  // The day's limit, with `limit_reached`.
  readonly limit?: number;

  constructor(code: AiFailure, limit?: number) {
    super(`AI request failed: ${code}`);
    this.name = 'AiError';
    this.code = code;
    this.limit = limit;
  }
}

const FUNCTION_NAME = 'ai';
// The installation's id, for the server's per-device daily limit (plan 5.5).
const INSTALL_HEADER = 'x-install-id';
// The App Check token (plan 5.5): the server checks the call comes from this app.
const APP_CHECK_HEADER = 'X-Firebase-AppCheck';
const MOCK_DELAY_MS = 900;
// What the mock reports as left today: the subscriber's daily limit minus this call.
const MOCK_REMAINING = 49;
const MOCK_IMPORT_REMAINING = 19;
const MOCK_AUTHOR_ID = 'mock-user';

const isMock = (): boolean => !getSupabase() && getConfig().appEnv === 'development';

const mockDelay = () => new Promise(resolve => setTimeout(resolve, MOCK_DELAY_MS));

const throwIfCancelled = (signal: AbortSignal | undefined) => {
  if (signal?.aborted) throw new AiError('cancelled');
};

const failureFrom = async (error: unknown): Promise<AiError> => {
  if (error instanceof FunctionsFetchError) return new AiError('offline');
  if (error instanceof FunctionsHttpError) {
    const response: unknown = error.context;
    const body = response instanceof Response ? await response.json().catch(() => null) : null;
    const parsed = aiErrorBodySchema.safeParse(body);
    if (parsed.success) return new AiError(parsed.data.error, parsed.data.limit);
  }
  return new AiError('unavailable');
};

// One call of the `ai` function: the answer is parsed with the schema the server checks it with.
const invoke = async <Reply>(
  request: AiRequest,
  schema: z.ZodType<Reply>,
  signal?: AbortSignal,
): Promise<Reply> => {
  const supabase = getSupabase();
  if (!supabase) throw new AiError('unavailable');
  const appCheckToken = await getAppCheckToken();
  const { data, error } = await supabase.functions.invoke(FUNCTION_NAME, {
    body: request,
    headers: {
      [INSTALL_HEADER]: installId(),
      ...(appCheckToken ? { [APP_CHECK_HEADER]: appCheckToken } : {}),
    },
    ...(signal ? { signal } : {}),
  });
  throwIfCancelled(signal);
  if (error) throw await failureFrom(error);
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new AiError('invalid_answer');
  return parsed.data;
};

const mockIds = () => ({ recipeId: `mock-${Date.now()}`, authorId: MOCK_AUTHOR_ID });

// Lays a recipe out on tracks (E4 «Розкласти паралельно»). Spends one action of the day's
// `create` limit; a failed call gives it back on the server.
export const parallelizeRecipe = async (input: ParallelizeRequest): Promise<ParallelizeReply> => {
  if (isMock()) {
    await mockDelay();
    return { result: mockParallelize(input, mockIds()), remaining: MOCK_REMAINING };
  }
  return invoke({ action: 'parallelize', input }, parallelizeReplySchema);
};

// E1 · «З PDF-файлу» in the background (owner decision 11.12.2026): the server answers with a job
// at once and works on after that; the app watches the job's row (`fetchAiJob`) and deletes it
// once it has the result. Reading spends one `import` action, each laid-out recipe one `create`.
const MOCK_PDF_RECIPES = [
  {
    title: 'Омлет',
    text: 'Омлет\nЯйця — 3 шт\nМолоко — 50 мл\nЗбити яйця з молоком\nСмажити на сковороді 5 хв',
  },
  {
    title: 'Гречка з грибами',
    text: 'Гречка з грибами\nГречка — 200 г\nПечериці — 300 г\nВарити гречку 15 хв\nСмажити гриби 10 хв\nЗмішати',
  },
  {
    title: 'Салат із томатів',
    text: 'Салат із томатів\nТомати — 4 шт\nЦибуля — 1 шт\nНарізати томати й цибулю\nЗаправити олією',
  },
];
// The mock's jobs: each ends a few seconds after it starts.
const MOCK_JOB_MS = 4000;
const mockJobs = new Map<string, { createdAt: number; result: PdfJobResult }>();

const mockJob = (result: PdfJobResult): AiJobReply => {
  const jobId = `00000000-0000-4000-8000-${String(Date.now()).padStart(12, '0').slice(-12)}`;
  mockJobs.set(jobId, { createdAt: Date.now(), result });
  return { jobId };
};

export const startPdfRead = async (input: ImportPdfRequest): Promise<AiJobReply> => {
  if (isMock()) {
    await mockDelay();
    return mockJob({ stage: 'found', recipes: MOCK_PDF_RECIPES });
  }
  return invoke({ action: 'pdf_read', input }, aiJobReplySchema);
};

export const startPdfLayout = async (input: PdfLayoutRequest): Promise<AiJobReply> => {
  if (isMock()) {
    await mockDelay();
    const recipes = input.recipes.map(recipe =>
      mockParallelize({ kind: 'text', locale: input.locale, ...recipe }, mockIds()),
    );
    return mockJob({ stage: 'laid_out', recipes, failed: 0, limited: 0 });
  }
  return invoke({ action: 'pdf_layout', input }, aiJobReplySchema);
};

// The job as its row says, or null when there is no such row (deleted, or not this person's).
// Without the network: `offline`.
export const fetchAiJob = async (jobId: string): Promise<AiJob | null> => {
  if (isMock()) {
    const job = mockJobs.get(jobId);
    if (!job) return null;
    return Date.now() - job.createdAt < MOCK_JOB_MS
      ? { id: jobId, status: 'running', createdAt: job.createdAt }
      : { id: jobId, status: 'done', createdAt: job.createdAt, result: job.result };
  }
  const supabase = getSupabase();
  if (!supabase) throw new AiError('unavailable');
  const { data, error } = await supabase
    .from('ai_jobs')
    .select('id, status, result, error, created_at')
    .eq('id', jobId)
    .maybeSingle();
  if (error) throw new AiError('offline');
  if (!data) return null;
  const row = aiJobRowSchema.safeParse(data);
  return row.success ? jobFromRow(row.data) : null;
};

// The result is on the device now; the row with the person's recipe text goes. Nobody waits for
// it: a row left behind is removed by the server after three days.
export const deleteAiJob = (jobId: string): void => {
  if (isMock()) {
    mockJobs.delete(jobId);
    return;
  }
  const supabase = getSupabase();
  if (!supabase) return;
  void supabase
    .from('ai_jobs')
    .delete()
    .eq('id', jobId)
    .then(({ error }) => {
      if (error) reportError(error, 'ai.deleteJob');
    });
};

// E6 · AI-генерація: a new recipe on tracks. Same `create` limit. `requestId` names the call, so
// «Скасувати» can give its action back (`cancelGeneration`).
export const generateRecipe = async (
  input: GenerateRequest,
  options: { signal?: AbortSignal; requestId?: string } = {},
): Promise<GenerateReply> => {
  const { signal, requestId } = options;
  if (isMock()) {
    await mockDelay();
    throwIfCancelled(signal);
    return { result: mockGenerate(input, mockIds()), remaining: MOCK_REMAINING };
  }
  return invoke(
    { action: 'generate', input, ...(requestId ? { requestId } : {}) },
    generateReplySchema,
    signal,
  );
};

// E6 «Скасувати — спроба не списується» (decided 06.12.2026, Т61): the server gives the
// generation's action back, up to a few times a day. Nobody waits for it; a failure is only
// reported, and without the network the action stays spent.
export const cancelGeneration = (requestId: string): void => {
  if (isMock() || !getSupabase()) return;
  invoke({ action: 'cancel', input: { requestId } }, cancelReplySchema).catch((error: unknown) => {
    if (!(error instanceof AiError && error.code === 'offline')) {
      reportError(error, 'ai.cancel');
    }
  });
};

// D1 «Перекласти»: the words of the recipe in the app's language. Same `create` limit, unless the
// server has the translation already: then it is free, and `remaining` is missing.
export const translateRecipe = async (input: TranslateRequest): Promise<TranslateReply> => {
  if (isMock()) {
    await mockDelay();
    return {
      translation: copyTranslation(input.recipe, input.target),
      remaining: MOCK_REMAINING,
    };
  }
  return invoke({ action: 'translate', input }, translateReplySchema);
};

// C4 · Фото продуктів: the catalogue products on the photo, by id. Spends one action of the day's
// `import` limit (shared with import by link); a failed call gives it back on the server.
export const recognizeProducts = async (
  input: RecognizeRequest,
  options: { signal?: AbortSignal } = {},
): Promise<RecognizeReply> => {
  const { signal } = options;
  if (isMock()) {
    await mockDelay();
    throwIfCancelled(signal);
    const { productIds } = mockRecognize(listProducts().map(product => product.id));
    return { productIds, remaining: MOCK_IMPORT_REMAINING };
  }
  return invoke({ action: 'recognize', input }, recognizeReplySchema, signal);
};
