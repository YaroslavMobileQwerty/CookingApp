import { createClient } from '@supabase/supabase-js';

import { mockModerate, type ModerationInput } from '~/domain/moderation/check';

import { createModelProvider } from '../ai/model';
import { handleModerationRequest } from './handler';

// The `moderation` edge function (plan 4.1). Deployed with `verify_jwt: false`: it checks the
// session itself, as `ai` does. The service role client reads the recipe's words and writes the
// verdict through `set_recipe_moderation`, which the app cannot call.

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
  userFromToken: async (token: string) => {
    const { data, error } = await admin.auth.getUser(token);
    return error ? null : (data.user?.id ?? null);
  },
  loadRecipe: async (recipeId: string) => {
    const { data: recipe, error } = await admin
      .from('recipes')
      .select('author_id, visibility, moderation, updated_at, title, description')
      .eq('id', recipeId)
      .is('deleted_at', null)
      .maybeSingle();
    if (error) throw error;
    if (!recipe) return null;
    const [ingredients, tracks, steps] = await Promise.all([
      admin.from('recipe_ingredients').select('name, "group"').eq('recipe_id', recipeId),
      admin.from('recipe_tracks').select('label').eq('recipe_id', recipeId),
      admin
        .from('recipe_steps')
        .select('title, text, timer_label, ring_label, action_label, reminders')
        .eq('recipe_id', recipeId)
        .order('position'),
    ]);
    for (const part of [ingredients, tracks, steps]) if (part.error) throw part.error;
    const reminderTexts = (value: unknown): string[] =>
      Array.isArray(value)
        ? value.flatMap(item =>
            item && typeof item === 'object' && 'text' in item ? [String(item.text)] : [],
          )
        : [];
    return {
      authorId: recipe.author_id as string | null,
      visibility: recipe.visibility as 'public' | 'private',
      moderation: recipe.moderation as 'pending' | 'approved' | 'rejected' | 'hidden',
      updatedAt: String(recipe.updated_at),
      texts: [
        String(recipe.title),
        String(recipe.description ?? ''),
        ...(ingredients.data ?? []).flatMap(item => [String(item.name), String(item.group ?? '')]),
        ...(tracks.data ?? []).map(track => String(track.label ?? '')),
        ...(steps.data ?? []).flatMap(step => [
          String(step.title ?? ''),
          String(step.text ?? ''),
          String(step.timer_label ?? ''),
          String(step.ring_label ?? ''),
          String(step.action_label ?? ''),
          ...reminderTexts(step.reminders),
        ]),
      ],
    };
  },
  provider: async () => {
    const { data, error } = await admin.from('ai_settings').select('provider').single();
    if (error) throw error;
    return createModelProvider(
      String(data.provider),
      task => mockModerate(task.input as ModerationInput),
      { env: key => Deno.env.get(key), fetch: (url, init) => fetch(url, init) },
    );
  },
  saveVerdict: async (
    recipeId: string,
    verdict: 'approved' | 'rejected',
    seenUpdatedAt: string,
  ) => {
    const { data, error } = await admin.rpc('set_recipe_moderation', {
      target: recipeId,
      verdict,
      seen_updated_at: seenUpdatedAt,
    });
    if (error) throw error;
    return (data as 'pending' | 'approved' | 'rejected' | 'hidden' | null) ?? null;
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
    const reply = await handleModerationRequest(request.headers.get('Authorization'), body, deps);
    return json(reply.status, reply.body);
  } catch (error) {
    console.error('moderation failed', error);
    return json(503, { error: 'unavailable' });
  }
});
