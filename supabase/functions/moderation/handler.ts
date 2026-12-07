import { z } from 'zod';

import {
  type ModerationAnswer,
  moderationAnswerSchema,
  moderationRequestSchema,
  moderationTexts,
  type RecipeModeration,
  verdictStatus,
} from '~/domain/moderation/check';

import type { ModelProvider } from '../ai/model';

// The `moderation` edge function without Deno (plan 4.1): the AI check before a recipe becomes
// public. The author asks for it once the recipe is on the server; the function reads the words
// itself, so the app cannot send other text than the one stored. It spends no AI limit: the check
// is ours, not the user's action. `index.ts` wires the real dependencies.

export interface StoredRecipe {
  authorId: string | null;
  visibility: 'public' | 'private';
  moderation: RecipeModeration;
  // When the words were last written: the verdict applies only to this version.
  updatedAt: string;
  texts: string[];
}

export interface ModerationDeps {
  userFromToken: (token: string) => Promise<string | null>;
  loadRecipe: (recipeId: string) => Promise<StoredRecipe | null>;
  provider: () => Promise<ModelProvider | null>;
  // Writes the verdict if the recipe is still the version that was read; returns the status after.
  saveVerdict: (
    recipeId: string,
    verdict: 'approved' | 'rejected',
    seenUpdatedAt: string,
  ) => Promise<RecipeModeration | null>;
  logError: (message: string, error?: unknown) => void;
}

export type ModerationErrorCode =
  'unauthorized' | 'bad_request' | 'not_found' | 'unavailable' | 'invalid_answer';

const STATUS: Record<ModerationErrorCode, number> = {
  unauthorized: 401,
  bad_request: 400,
  not_found: 404,
  unavailable: 503,
  invalid_answer: 502,
};

export interface ModerationReply {
  status: number;
  body: { moderation: RecipeModeration } | { error: ModerationErrorCode };
}

const fail = (error: ModerationErrorCode): ModerationReply => ({
  status: STATUS[error],
  body: { error },
});

const ok = (moderation: RecipeModeration): ModerationReply => ({
  status: 200,
  body: { moderation },
});

const bearer = (authorization: string | null): string | null =>
  authorization?.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;

const ATTEMPTS = 2;

export const MODERATION_SYSTEM = [
  'You check a home-cooking recipe written by a user before other people can see it.',
  'Answer with JSON that matches the given schema exactly, and nothing else.',
  'Reject it when any text is spam or advertising, insults or hate, sexual content, advice that',
  'is dangerous to health (for example raw chicken, unsafe canning, toxic ingredients), someone',
  "else's personal data, or when it is not a recipe at all. Name every reason in `flags`.",
  'Approve everything else; poor style, mistakes and unusual tastes are not reasons to reject.',
].join('\n');

const ask = async (provider: ModelProvider, texts: string[]): Promise<ModerationAnswer | null> => {
  const task = {
    name: 'moderate' as const,
    system: MODERATION_SYSTEM,
    prompt: ['The recipe texts as JSON:', JSON.stringify(texts)].join('\n'),
    schema: z.toJSONSchema(moderationAnswerSchema) as Record<string, unknown>,
    input: { texts },
  };
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const parsed = moderationAnswerSchema.safeParse(await provider.generateJson(task));
    if (parsed.success) return parsed.data;
  }
  return null;
};

export const handleModerationRequest = async (
  authorization: string | null,
  body: unknown,
  deps: ModerationDeps,
): Promise<ModerationReply> => {
  const token = bearer(authorization);
  const userId = token ? await deps.userFromToken(token) : null;
  if (!userId) return fail('unauthorized');

  const request = moderationRequestSchema.safeParse(body);
  if (!request.success) return fail('bad_request');
  const { recipeId } = request.data;

  // Someone else's recipe answers as a missing one: the function says nothing about it.
  const recipe = await deps.loadRecipe(recipeId);
  if (!recipe || recipe.authorId !== userId) return fail('not_found');

  // A private recipe needs no check; a hidden one waits for a person; a checked one is done.
  if (recipe.visibility === 'private' || recipe.moderation !== 'pending') {
    return ok(recipe.moderation);
  }

  const provider = await deps.provider();
  if (!provider) return fail('unavailable');

  let answer: ModerationAnswer | null;
  try {
    answer = await ask(provider, moderationTexts(recipe.texts));
  } catch (error) {
    deps.logError(`moderation provider ${provider.id} failed`, error);
    return fail('unavailable');
  }
  if (!answer) {
    deps.logError(`moderation invalid answer from ${provider.id}`);
    return fail('invalid_answer');
  }

  const status = await deps.saveVerdict(recipeId, verdictStatus(answer), recipe.updatedAt);
  return ok(status ?? 'pending');
};
