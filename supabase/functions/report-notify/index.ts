import { createClient } from '@supabase/supabase-js';

import { handleReportNotify, type ReportEmail } from './handler';

// The `report-notify` edge function (Т65). Called by a database webhook on `reports` inserts with
// `x-report-secret`; deployed with `verify_jwt: false`. Emails go through Resend (free plan) only
// when RESEND_API_KEY and REPORT_NOTIFY_TO are set; otherwise they are written to the log (mock).

declare const Deno: {
  serve: (handler: (request: Request) => Response | Promise<Response>) => unknown;
  env: { get: (key: string) => string | undefined };
};

const env = (key: string): string => {
  const value = Deno.env.get(key);
  if (!value) throw new Error(`${key} is not set`);
  return value;
};

const admin = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const RESEND_URL = 'https://api.resend.com/emails';
// Resend's shared sender works without a domain of our own, but only to the account's address.
const DEFAULT_FROM = 'onboarding@resend.dev';

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const send = async (email: ReportEmail) => {
  const key = Deno.env.get('RESEND_API_KEY');
  const to = Deno.env.get('REPORT_NOTIFY_TO');
  if (!key || !to) {
    console.log('report-notify (mock)', email.subject);
    return;
  }
  const response = await fetch(RESEND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      from: Deno.env.get('REPORT_NOTIFY_FROM') ?? DEFAULT_FROM,
      to: to.split(',').map(address => address.trim()),
      subject: email.subject,
      text: email.text,
    }),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}`);
};

const deps = {
  secret: Deno.env.get('REPORT_WEBHOOK_SECRET'),
  openCount: async (kind: string, targetId: string) => {
    const { count, error } = await admin
      .from('reports')
      .select('id', { count: 'exact', head: true })
      .eq('target_kind', kind)
      .eq('target_id', targetId)
      .eq('status', 'open');
    if (error) throw error;
    return count ?? 0;
  },
  send,
  logError: (message: string, error?: unknown) => console.error(message, error),
};

Deno.serve(async request => {
  if (request.method !== 'POST') return json(405, { error: 'bad_request' });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const reply = await handleReportNotify(request.headers.get('x-report-secret'), body, deps);
  return json(reply.status, reply.body);
});
