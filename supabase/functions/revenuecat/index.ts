import { createClient } from '@supabase/supabase-js';

import { handleRevenueCatEvent } from './handler';

// The `revenuecat` edge function (plan 3.4): the RevenueCat webhook. Deployed with
// `verify_jwt: false`, since RevenueCat sends no Supabase session; it checks the
// `Authorization` value set in the RevenueCat webhook against the `REVENUECAT_WEBHOOK_AUTH`
// function secret instead.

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

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const deps = {
  expectedAuthorization: Deno.env.get('REVENUECAT_WEBHOOK_AUTH') ?? null,
  record: async (userId: string, kind: 'extend' | 'expire', until: Date, paidAt: Date | null) => {
    const { error } = await admin.rpc('record_subscription_event', {
      target_user: userId,
      kind,
      until: until.toISOString(),
      paid_at: paidAt?.toISOString() ?? null,
    });
    if (error) throw error;
  },
  transfer: async (fromUser: string, toUser: string) => {
    const { error } = await admin.rpc('transfer_subscription', {
      from_user: fromUser,
      to_user: toUser,
    });
    if (error) throw error;
  },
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
  try {
    const reply = await handleRevenueCatEvent(request.headers.get('Authorization'), body, deps);
    return json(reply.status, reply.body);
  } catch (error) {
    // A user that does not exist (deleted account) fails the foreign key: answering 500 makes
    // RevenueCat retry, which is right for a passing outage and harmless otherwise.
    deps.logError('revenuecat failed', error);
    return json(500, { error: 'failed' });
  }
});
