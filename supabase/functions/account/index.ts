import { createClient } from '@supabase/supabase-js';

import { handleAccountDeletion } from './handler';

// The `account` edge function (plan 4.3): POST deletes the caller's account. Deployed with
// `verify_jwt: false`; it checks the session itself.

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

const PAGE = 100;

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

// Every file under `folder`, one level of subfolders deep (`<userId>/<recipeId>/…`).
const listFiles = async (bucket: string, folder: string): Promise<string[]> => {
  const paths: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await admin.storage.from(bucket).list(folder, { limit: PAGE, offset });
    if (error) throw error;
    for (const item of data ?? []) {
      const path = `${folder}/${item.name}`;
      // Folders have no id.
      if (item.id) paths.push(path);
      else paths.push(...(await listFiles(bucket, path)));
    }
    if (!data || data.length < PAGE) return paths;
  }
};

const removeAll = async (bucket: string, folder: string) => {
  const paths = await listFiles(bucket, folder);
  for (let start = 0; start < paths.length; start += PAGE) {
    const { error } = await admin.storage.from(bucket).remove(paths.slice(start, start + PAGE));
    if (error) throw error;
  }
};

const deps = {
  userFromToken: async (token: string) => {
    const { data, error } = await admin.auth.getUser(token);
    return error ? null : (data.user?.id ?? null);
  },
  removeFiles: async (userId: string) => {
    await removeAll('recipe-media', userId);
    await removeAll('avatars', userId);
    await removeAll('community-media', userId);
  },
  deleteUser: async (userId: string) => {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw error;
  },
  logError: (message: string, error?: unknown) => console.error(message, error),
};

Deno.serve(async request => {
  if (request.method !== 'POST') return json(405, { error: 'bad_request' });
  const reply = await handleAccountDeletion(request.headers.get('Authorization'), deps);
  return json(reply.status, reply.body);
});
