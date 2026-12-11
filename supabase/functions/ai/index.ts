import { createClient } from '@supabase/supabase-js';
// eslint-disable-next-line import/no-unresolved -- Deno takes it from npm (deno.json), not node_modules
import { getDocumentProxy } from 'unpdf';

import { parseRecipeTranslation } from '~/domain/recipe/schema';
import type { RecipeTranslation } from '~/domain/recipe/translation';
import { recipeFromRows } from '~/shared/api/recipeRows';

import { readPdfPages } from '~/domain/ai/importPdf';
import { type PdfJobPushData, pdfJobPushBody, type PdfJobPushKind } from '~/domain/ai/pdfJob';
import type { RecognizeCandidate } from '~/domain/ai/recognize';

import { APP_CHECK_HEADER, passesAppCheck } from './appCheck';
import {
  type AiBucket,
  type ConsumeAnswer,
  type DeviceAnswer,
  handleAiRequest,
  type JobEnd,
} from './handler';
import { createProvider } from './provider';

// The `ai` edge function (plan 2.3). Deployed with `verify_jwt: false`: it checks the session
// itself (`auth.getUser`), which also works with the new publishable keys. The service role
// client reaches the limit tables and functions, which the app cannot.

declare const Deno: {
  serve: (handler: (request: Request) => Response | Promise<Response>) => unknown;
  env: { get: (key: string) => string | undefined };
};

// Supabase's runtime: work that goes on after the reply, within the function's time limit.
declare const EdgeRuntime: { waitUntil: (work: Promise<unknown>) => void };

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

const env = (key: string): string => {
  const value = Deno.env.get(key);
  if (!value) throw new Error(`${key} is not set`);
  return value;
};

const admin = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Reads as the user, so the recipe tables' row level security decides what they may translate.
const asUser = (token: string) =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

// A real provider's key is a function secret (OPENAI_API_KEY, GEMINI_API_KEY).
const remote = {
  env: (key: string) => Deno.env.get(key),
  fetch: (url: string, init: RequestInit) => fetch(url, init),
};

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const deps = {
  userFromToken: async (token: string) => {
    const { data, error } = await admin.auth.getUser(token);
    return error ? null : (data.user?.id ?? null);
  },
  provider: async () => {
    const { data, error } = await admin.from('ai_settings').select('provider').single();
    if (error) throw error;
    return createProvider(String(data.provider), remote);
  },
  consume: async (userId: string, bucket: AiBucket) => {
    const { data, error } = await admin.rpc('consume_ai_action', {
      target_user: userId,
      target_bucket: bucket,
    });
    if (error) throw error;
    return data as ConsumeAnswer;
  },
  consumeRequest: async (userId: string, bucket: AiBucket, requestId: string) => {
    const { data, error } = await admin.rpc('consume_ai_request', {
      target_user: userId,
      target_bucket: bucket,
      target_request: requestId,
    });
    if (error) throw error;
    return data as ConsumeAnswer;
  },
  refund: async (userId: string, requestId: string) => {
    const { data, error } = await admin.rpc('refund_ai_request', {
      target_user: userId,
      target_request: requestId,
    });
    if (error) throw error;
    return { refunded: Boolean((data as { refunded?: boolean } | null)?.refunded) };
  },
  serverRecipe: async (token: string, recipeId: string) => {
    const client = asUser(token);
    const [recipe, tracks, ingredients, steps] = await Promise.all([
      client.from('recipes').select('*').eq('id', recipeId).is('deleted_at', null).maybeSingle(),
      client.from('recipe_tracks').select('*').eq('recipe_id', recipeId),
      client.from('recipe_ingredients').select('*').eq('recipe_id', recipeId),
      client.from('recipe_steps').select('*').eq('recipe_id', recipeId),
    ]);
    const failed = [recipe, tracks, ingredients, steps].find(result => result.error);
    if (failed?.error) throw failed.error;
    if (!recipe.data) return null;
    const parsed = recipeFromRows({
      recipe: recipe.data,
      tracks: tracks.data ?? [],
      ingredients: ingredients.data ?? [],
      steps: steps.data ?? [],
    });
    return parsed.ok ? { recipe: parsed.recipe, updatedAt: String(recipe.data.updated_at) } : null;
  },
  storedTranslation: async (recipeId: string, locale: string) => {
    const { data, error } = await admin
      .from('recipe_translations')
      .select('content, updated_at')
      .eq('recipe_id', recipeId)
      .eq('locale', locale)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const parsed = parseRecipeTranslation(data.content);
    return parsed.ok
      ? { translation: parsed.translation, updatedAt: String(data.updated_at) }
      : null;
  },
  saveTranslation: async (translation: RecipeTranslation) => {
    const { error } = await admin.from('recipe_translations').upsert({
      recipe_id: translation.recipeId,
      locale: translation.locale,
      content: translation,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
  },
  release: async (userId: string, bucket: AiBucket) => {
    const { error } = await admin.rpc('release_ai_action', {
      target_user: userId,
      target_bucket: bucket,
    });
    if (error) console.error('ai.release failed', error);
  },
  // The whole catalogue (a few hundred rows): the name in the photo's language, else in English.
  catalogue: async (locale: string): Promise<RecognizeCandidate[]> => {
    const { data, error } = await admin
      .from('product_names')
      .select('product_id, locale, name')
      .in('locale', locale === 'en' ? ['en'] : [locale, 'en']);
    if (error) throw error;
    const names = new Map<string, string>();
    for (const row of data ?? []) {
      if (row.locale === locale || !names.has(row.product_id)) names.set(row.product_id, row.name);
    }
    return [...names].map(([id, name]) => ({ id, name }));
  },
  consumeDevice: async (installId: string, bucket: AiBucket) => {
    const { data, error } = await admin.rpc('consume_ai_device', {
      target_install: installId,
      target_bucket: bucket,
    });
    if (error) throw error;
    return data as DeviceAnswer;
  },
  releaseDevice: async (installId: string, bucket: AiBucket) => {
    const { error } = await admin.rpc('release_ai_device', {
      target_install: installId,
      target_bucket: bucket,
    });
    if (error) console.error('ai.releaseDevice failed', error);
  },
  // E1 «З PDF»: the pages' text in reading order, as far as the model reads. A plain loop over
  // the bytes: a file of 20 MB is too long for a callback per byte.
  pdfText: async (base64: string) => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const document = await getDocumentProxy(bytes);
    return readPdfPages(document.numPages, async pageNumber => {
      const { items } = await (await document.getPage(pageNumber)).getTextContent();
      return items
        .map(item => ('str' in item ? `${item.str}${item.hasEOL ? '\n' : ''}` : ''))
        .join('');
    });
  },
  createJob: async (userId: string) => {
    const { data, error } = await admin
      .from('ai_jobs')
      .insert({ user_id: userId, kind: 'pdf' })
      .select('id')
      .single();
    if (error) throw error;
    return String(data.id);
  },
  finishJob: async (jobId: string, end: JobEnd) => {
    const { error } = await admin
      .from('ai_jobs')
      .update({
        status: end.status,
        result: end.status === 'done' ? end.result : null,
        error: end.status === 'failed' ? end.error : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId);
    if (error) throw error;
  },
  // Every device of the person, in its language, like the `push` function. Sent only when
  // PUSH_MODE is `live`; otherwise written to the log (mock).
  notifyJob: async (userId: string, jobId: string, kind: PdfJobPushKind) => {
    const { data, error } = await admin
      .from('push_tokens')
      .select('token, locale')
      .eq('user_id', userId);
    if (error) throw error;
    const payload: PdfJobPushData = { kind: 'pdf_job', jobId };
    const messages = (data ?? []).map(row => ({
      to: String(row.token),
      body: pdfJobPushBody(kind, String(row.locale)),
      data: payload,
      sound: 'default',
    }));
    if (messages.length === 0) return;
    if (Deno.env.get('PUSH_MODE') !== 'live') {
      console.log('ai.pdf job push (mock)', messages.length, kind);
      return;
    }
    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages),
    });
    if (!response.ok) throw new Error(`Expo push ${response.status}`);
  },
  background: (work: Promise<unknown>) => {
    EdgeRuntime.waitUntil(
      work.catch((error: unknown) => console.error('ai background work failed', error)),
    );
  },
  newId: () => crypto.randomUUID(),
  logError: (message: string, error?: unknown) => console.error(message, error),
};

// App Check (appCheck.ts): off until FIREBASE_PROJECT_NUMBER is set, then watched, then enforced
// with APP_CHECK_MODE=enforce. A refused token reads as `unauthorized`, like a missing session.
const appCheckDeps = { fetch: (url: string) => fetch(url), now: () => Date.now() };

Deno.serve(async request => {
  if (request.method !== 'POST') return json(405, { error: 'bad_request' });
  const isAppChecked = await passesAppCheck(
    request.headers.get(APP_CHECK_HEADER),
    key => Deno.env.get(key),
    appCheckDeps,
    (message, detail) => console.warn(message, detail),
  ).catch((error: unknown) => {
    // A failure of the check itself never blocks cooking help; it is logged.
    console.error('ai.appCheck failed', error);
    return true;
  });
  if (!isAppChecked) return json(401, { error: 'unauthorized' });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  try {
    const reply = await handleAiRequest(
      request.headers.get('Authorization'),
      body,
      deps,
      request.headers.get('x-install-id'),
    );
    return json(reply.status, reply.body);
  } catch (error) {
    console.error('ai failed', error);
    return json(503, { error: 'unavailable' });
  }
});
