import { createClient } from '@supabase/supabase-js';

import { handlePushRequest, type PushMessage } from './handler';

// The `push` edge function (plan 4.3). Called by a database webhook on `notifications` inserts
// with `x-push-secret`; deployed with `verify_jwt: false`. Pushes go through the Expo push service
// only when PUSH_MODE is `live`; otherwise they are written to the log (mock).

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

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
// The Expo push service takes up to a hundred messages a request.
const BATCH = 100;

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const sendLive = async (messages: PushMessage[]) => {
  for (let start = 0; start < messages.length; start += BATCH) {
    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages.slice(start, start + BATCH)),
    });
    if (!response.ok) throw new Error(`Expo push ${response.status}`);
  }
};

const deps = {
  secret: Deno.env.get('PUSH_WEBHOOK_SECRET'),
  preferences: async (userId: string) => {
    const { data, error } = await admin
      .from('user_preferences')
      .select('notify_comments, notify_friends')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data ? { comments: data.notify_comments, friends: data.notify_friends } : null;
  },
  devices: async (userId: string) => {
    const { data, error } = await admin
      .from('push_tokens')
      .select('token, locale')
      .eq('user_id', userId);
    if (error) throw error;
    return (data ?? []).map(row => ({ token: String(row.token), locale: String(row.locale) }));
  },
  actorName: async (userId: string) => {
    const { data, error } = await admin
      .from('profiles')
      .select('display_name')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return (data?.display_name as string | null | undefined) ?? null;
  },
  send: async (messages: PushMessage[]) => {
    if (Deno.env.get('PUSH_MODE') === 'live') {
      await sendLive(messages);
      return;
    }
    console.log(
      'push (mock)',
      messages.length,
      messages.map(message => message.data.kind),
    );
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
  const reply = await handlePushRequest(request.headers.get('x-push-secret'), body, deps);
  return json(reply.status, reply.body);
});
