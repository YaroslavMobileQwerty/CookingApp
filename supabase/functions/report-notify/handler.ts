import { z } from 'zod';

// The `report-notify` edge function without Deno (decided 06.12.2026, Т65): the team learns of a
// new report by email. A database webhook on `reports` inserts calls it with the new row. One
// email for the first open report of a thing, then one for every fifth, so a pile-on does not
// flood the inbox. The email carries no reporter. `index.ts` wires the real dependencies.

export interface ReportEmail {
  subject: string;
  text: string;
}

export interface ReportNotifyDeps {
  // The shared secret the webhook sends in `x-report-secret`; unset means not configured.
  secret: string | undefined;
  // Open reports of the thing, this one included.
  openCount: (kind: string, targetId: string) => Promise<number>;
  send: (email: ReportEmail) => Promise<void>;
  logError: (message: string, error?: unknown) => void;
}

export type ReportNotifyErrorCode = 'unauthorized' | 'bad_request' | 'unavailable';

export interface ReportNotifyReply {
  status: number;
  body: { sent: boolean } | { error: ReportNotifyErrorCode };
}

const STATUS: Record<ReportNotifyErrorCode, number> = {
  unauthorized: 401,
  bad_request: 400,
  unavailable: 503,
};

const fail = (error: ReportNotifyErrorCode): ReportNotifyReply => ({
  status: STATUS[error],
  body: { error },
});

export const REPEAT_EVERY = 5;

const webhookSchema = z.object({
  type: z.literal('INSERT'),
  table: z.literal('reports'),
  record: z.object({
    target_kind: z.string(),
    target_id: z.string(),
    reason: z.string(),
    comment: z.string().default(''),
  }),
});

export const shouldNotify = (openCount: number): boolean =>
  openCount === 1 || (openCount > 0 && openCount % REPEAT_EVERY === 0);

export const reportEmail = (
  report: { target_kind: string; target_id: string; reason: string; comment: string },
  openCount: number,
): ReportEmail => ({
  subject: `Скарга: ${report.target_kind} · ${report.reason} (${openCount})`,
  text: [
    `Що: ${report.target_kind} ${report.target_id}`,
    `Причина: ${report.reason}`,
    ...(report.comment.trim() ? [`Коментар: ${report.comment.trim()}`] : []),
    `Відкритих скарг на це: ${openCount}`,
    '',
    'Черга — представлення moderation_queue у Supabase. Рішення в SQL Editor:',
    `select public.resolve_reports('${report.target_kind}', '${report.target_id}', 'hide');`,
    `select public.resolve_reports('${report.target_kind}', '${report.target_id}', 'dismiss');`,
  ].join('\n'),
});

export const handleReportNotify = async (
  secretHeader: string | null,
  body: unknown,
  deps: ReportNotifyDeps,
): Promise<ReportNotifyReply> => {
  if (!deps.secret) return fail('unavailable');
  if (secretHeader !== deps.secret) return fail('unauthorized');
  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) return fail('bad_request');
  const report = parsed.data.record;
  try {
    const openCount = await deps.openCount(report.target_kind, report.target_id);
    if (!shouldNotify(openCount)) return { status: 200, body: { sent: false } };
    await deps.send(reportEmail(report, openCount));
    return { status: 200, body: { sent: true } };
  } catch (error) {
    deps.logError('report-notify failed', error);
    return fail('unavailable');
  }
};
