import { z } from 'zod';

import { asPushLocale, type PushLocale } from '~/domain/notifications/feed';

import { AI_ERROR_CODES, type AiErrorCode } from './contract';
import { type PdfRecipe, pdfRecipeSchema, MAX_PDF_RECIPES } from './importPdf';
import { type ParallelizeResult, parallelizeResultSchema } from './parallelize';

// E1 «З PDF-файлу» in the background (owner decision 11.12.2026). The server reads the file and
// lays recipes out after it has answered the app; the end is written to a row of `ai_jobs` and
// sent as a push. The app watches the row while it is open and picks the end up whenever it comes
// back, wherever the person is.

// A job still running after this long is taken as failed: the server stopped without writing.
export const PDF_JOB_STALE_MS = 10 * 60 * 1000;
// How often the open app looks at a running job.
export const PDF_JOB_POLL_MS = 3000;

// What a finished job holds.
// - found: several recipes are in the file; the person ticks the ones to lay out;
// - laid_out: the recipes on tracks; `failed` could not be laid out, `limited` were left out
//   because the day's limit ran out.
export type PdfJobResult =
  | { stage: 'found'; recipes: PdfRecipe[] }
  | { stage: 'laid_out'; recipes: ParallelizeResult[]; failed: number; limited: number };

export const pdfJobResultSchema = z.discriminatedUnion('stage', [
  z.object({
    stage: z.literal('found'),
    recipes: z.array(pdfRecipeSchema).min(1).max(MAX_PDF_RECIPES),
  }),
  z.object({
    stage: z.literal('laid_out'),
    recipes: z.array(parallelizeResultSchema).min(1),
    failed: z.number().int().nonnegative(),
    limited: z.number().int().nonnegative(),
  }),
]) satisfies z.ZodType<PdfJobResult>;

export type AiJobStatus = 'running' | 'done' | 'failed';

export type AiJob =
  | { id: string; status: 'running'; createdAt: number }
  | { id: string; status: 'done'; createdAt: number; result: PdfJobResult }
  | { id: string; status: 'failed'; createdAt: number; error: AiErrorCode };

// A row of `ai_jobs` as the app reads it (its owner only, by row level security).
export const aiJobRowSchema = z.object({
  id: z.uuid(),
  status: z.enum(['running', 'done', 'failed']),
  result: z.unknown().nullable(),
  error: z.string().nullable(),
  created_at: z.string(),
});

// A row that does not hold what its status says is a failed job: the app cannot use it.
export const jobFromRow = (row: z.infer<typeof aiJobRowSchema>): AiJob => {
  const createdAt = Date.parse(row.created_at);
  if (row.status === 'running') return { id: row.id, status: 'running', createdAt };
  if (row.status === 'done') {
    const result = pdfJobResultSchema.safeParse(row.result);
    if (result.success) return { id: row.id, status: 'done', createdAt, result: result.data };
    return { id: row.id, status: 'failed', createdAt, error: 'invalid_answer' };
  }
  const error = z.enum(AI_ERROR_CODES).safeParse(row.error);
  return {
    id: row.id,
    status: 'failed',
    createdAt,
    error: error.success ? error.data : 'unavailable',
  };
};

export const isJobStale = (job: { createdAt: number }, now: number): boolean =>
  now - job.createdAt > PDF_JOB_STALE_MS;

// The push at the end of a job, written on the server, where the app's i18n does not reach.
export type PdfJobPushKind = 'found' | 'ready_one' | 'ready_many' | 'failed';

export const pdfJobPushKind = (
  end: { status: 'done'; result: PdfJobResult } | { status: 'failed' },
): PdfJobPushKind => {
  if (end.status === 'failed') return 'failed';
  if (end.result.stage === 'found') return 'found';
  return end.result.recipes.length > 1 ? 'ready_many' : 'ready_one';
};

const PUSH_TEXTS: Record<PushLocale, Record<PdfJobPushKind, string>> = {
  uk: {
    found: 'PDF-файл прочитано. Обери, які рецепти додати',
    ready_one: 'Рецепт із PDF-файлу готовий',
    ready_many: 'Рецепти з PDF-файлу готові',
    failed: 'Не вдалося прочитати PDF-файл',
  },
  en: {
    found: 'Your PDF is read. Pick the recipes to add',
    ready_one: 'Your recipe from the PDF is ready',
    ready_many: 'Your recipes from the PDF are ready',
    failed: "Couldn't read the PDF",
  },
  de: {
    found: 'Die PDF ist gelesen. Wähle die Rezepte aus',
    ready_one: 'Dein Rezept aus der PDF ist fertig',
    ready_many: 'Deine Rezepte aus der PDF sind fertig',
    failed: 'Die PDF konnte nicht gelesen werden',
  },
  pt: {
    found: 'O PDF foi lido. Escolha as receitas para adicionar',
    ready_one: 'Sua receita do PDF está pronta',
    ready_many: 'Suas receitas do PDF estão prontas',
    failed: 'Não foi possível ler o PDF',
  },
};

export const pdfJobPushBody = (kind: PdfJobPushKind, locale: string | null | undefined): string =>
  PUSH_TEXTS[asPushLocale(locale)][kind];

// What the push carries: a tap opens the app, which picks the job's end up.
export const pdfJobPushDataSchema = z.object({ kind: z.literal('pdf_job'), jobId: z.uuid() });
export type PdfJobPushData = z.infer<typeof pdfJobPushDataSchema>;
