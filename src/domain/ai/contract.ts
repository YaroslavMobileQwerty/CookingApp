import { z } from 'zod';

import type { RecipeTranslation } from '~/domain/recipe/translation';

import { type GenerateRequest, generateRequestSchema } from './generate';
import {
  type ImportPdfRequest,
  importPdfRequestSchema,
  type PdfLayoutRequest,
  pdfLayoutRequestSchema,
} from './importPdf';
import {
  type ParallelizeRequest,
  parallelizeRequestSchema,
  type ParallelizeResult,
  parallelizeResultSchema,
} from './parallelize';
import { type RecognizeRequest, recognizeRequestSchema } from './recognize';
import { type TranslateRequest, translateRequestSchema, translateResultSchema } from './translate';

// What the app sends to the `ai` edge function and what comes back (docs/02-architecture.md,
// «AI-функції на сервері»). One function, one envelope; each action adds a branch here.

// `generate` carries an id the app makes, so «Скасувати» can name it: `cancel` gives that
// request's action back (decided 06.12.2026, Т61). `cancel` spends nothing.
export interface CancelRequest {
  requestId: string;
}

export type AiRequest =
  | { action: 'parallelize'; input: ParallelizeRequest }
  | { action: 'generate'; input: GenerateRequest; requestId?: string }
  | { action: 'translate'; input: TranslateRequest }
  | { action: 'recognize'; input: RecognizeRequest }
  | { action: 'pdf_read'; input: ImportPdfRequest }
  | { action: 'pdf_layout'; input: PdfLayoutRequest }
  | { action: 'cancel'; input: CancelRequest };
export type AiAction = AiRequest['action'];
export type AiModelAction = Exclude<AiAction, 'cancel'>;

export const aiRequestSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('parallelize'), input: parallelizeRequestSchema }),
  z.object({
    action: z.literal('generate'),
    input: generateRequestSchema,
    requestId: z.uuid().optional(),
  }),
  z.object({ action: z.literal('translate'), input: translateRequestSchema }),
  z.object({ action: z.literal('recognize'), input: recognizeRequestSchema }),
  z.object({ action: z.literal('pdf_read'), input: importPdfRequestSchema }),
  z.object({ action: z.literal('pdf_layout'), input: pdfLayoutRequestSchema }),
  z.object({ action: z.literal('cancel'), input: z.object({ requestId: z.uuid() }) }),
]) satisfies z.ZodType<AiRequest>;

// Every way a call can fail, as the server reports it.
// - unauthorized: no valid session; bad_request: the input does not match the schema;
// - subscription_required, limit_reached: the paywall and the daily limit (J1);
// - invalid_answer: the model answered outside the schema twice; the action is given back;
// - unavailable: no provider configured, or the provider failed; the action is given back;
// - cancelled: the app cancelled this generation before it started; nothing was spent;
// - no_text: E1 «З PDF», the file has no recipe text (a scan, a picture); nothing was spent.
export const AI_ERROR_CODES = [
  'unauthorized',
  'bad_request',
  'subscription_required',
  'limit_reached',
  'invalid_answer',
  'unavailable',
  'cancelled',
  'no_text',
] as const;
export type AiErrorCode = (typeof AI_ERROR_CODES)[number];

export const AI_ERROR_STATUS: Record<AiErrorCode, number> = {
  unauthorized: 401,
  bad_request: 400,
  subscription_required: 402,
  limit_reached: 429,
  invalid_answer: 502,
  unavailable: 503,
  cancelled: 409,
  no_text: 422,
};

export interface AiErrorBody {
  error: AiErrorCode;
  // The day's limit, with `limit_reached`.
  limit?: number;
}

export const aiErrorBodySchema = z.object({
  error: z.enum(AI_ERROR_CODES),
  limit: z.number().int().nonnegative().optional(),
}) satisfies z.ZodType<AiErrorBody>;

export interface ParallelizeReply {
  result: ParallelizeResult;
  // Actions left today in the bucket this call used.
  remaining: number;
}

export const parallelizeReplySchema = z.object({
  result: parallelizeResultSchema,
  remaining: z.number().int().nonnegative(),
}) satisfies z.ZodType<ParallelizeReply>;

// E6: the generated recipe on tracks, checked on E7 like a laid-out one.
export type GenerateReply = ParallelizeReply;
export const generateReplySchema = parallelizeReplySchema;

// E1 «З PDF-файлу» (owner decision 11.12.2026): the server took the file or the ticked recipes and
// works on them in the background; the app watches the job (`domain/ai/pdfJob.ts`).
export interface AiJobReply {
  jobId: string;
}

export const aiJobReplySchema = z.object({ jobId: z.uuid() }) satisfies z.ZodType<AiJobReply>;

// `remaining` is missing when the translation was on the server already: it cost nothing.
export interface TranslateReply {
  translation: RecipeTranslation;
  remaining?: number;
}

export const translateReplySchema = z.object({
  translation: translateResultSchema,
  remaining: z.number().int().nonnegative().optional(),
}) satisfies z.ZodType<TranslateReply>;

// C4: the catalogue products on the photo, by id. Empty when nothing was recognised.
export interface RecognizeReply {
  productIds: string[];
  remaining: number;
}

export const recognizeReplySchema = z.object({
  productIds: z.array(z.string().min(1)),
  remaining: z.number().int().nonnegative(),
}) satisfies z.ZodType<RecognizeReply>;

export interface CancelReply {
  refunded: boolean;
}

export const cancelReplySchema = z.object({
  refunded: z.boolean(),
}) satisfies z.ZodType<CancelReply>;
