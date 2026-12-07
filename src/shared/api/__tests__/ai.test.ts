import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import type { GenerateRequest } from '~/domain/ai/generate';
import { mockGenerate } from '~/domain/ai/mockGenerate';
import { mockParallelize } from '~/domain/ai/mockParallelize';
import type { ParallelizeRequest } from '~/domain/ai/parallelize';
import { parseRecipe } from '~/domain/recipe/schema';
import { copyTranslation } from '~/domain/recipe/translation';
import {
  AiError,
  cancelGeneration,
  generateRecipe,
  parallelizeRecipe,
  recognizeProducts,
  translateRecipe,
} from '~/shared/api/ai';
import { getSupabase } from '~/shared/api/client';
import { getConfig } from '~/shared/config/environment';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

jest.mock('~/shared/api/client', () => ({ getSupabase: jest.fn() }));
jest.mock('~/shared/config/environment', () => ({
  getConfig: jest.fn(() => ({ appEnv: 'development', appVersion: '0.0.0' })),
}));

const INPUT: ParallelizeRequest = {
  kind: 'text',
  locale: 'uk',
  text: 'Яйця\nЗакип’ятити воду\nВарити яйця 8 хв',
};

const withInvoke = (answer: { data: unknown; error: unknown }) => {
  const invoke = jest.fn().mockResolvedValue(answer);
  jest
    .mocked(getSupabase)
    .mockReturnValue({ functions: { invoke } } as unknown as ReturnType<typeof getSupabase>);
  return invoke;
};

const httpError = (status: number, body: unknown) =>
  new FunctionsHttpError(new Response(JSON.stringify(body), { status }));

const failureOf = async (promise: Promise<unknown>): Promise<AiError> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AiError) return error;
    throw error;
  }
  throw new Error('expected a failure');
};

beforeEach(() => {
  jest.useRealTimers();
  jest.mocked(getSupabase).mockReturnValue(null);
  jest.mocked(getConfig).mockReturnValue({ appEnv: 'development' } as ReturnType<typeof getConfig>);
});

describe('parallelizeRecipe', () => {
  it('answers from the mock in a development build without a project', async () => {
    jest.useFakeTimers();

    const pending = parallelizeRecipe(INPUT);
    await jest.runAllTimersAsync();
    const reply = await pending;

    expect(reply.remaining).toBe(49);
    expect(reply.result.recipe.steps).toHaveLength(2);
  });

  it('is unavailable in a release build without a project', async () => {
    jest
      .mocked(getConfig)
      .mockReturnValue({ appEnv: 'production' } as ReturnType<typeof getConfig>);

    expect((await failureOf(parallelizeRecipe(INPUT))).code).toBe('unavailable');
  });

  it('sends the request to the ai function and parses the reply', async () => {
    const result = mockParallelize(INPUT, { recipeId: 'r1', authorId: 'u1' });
    const invoke = withInvoke({ data: { result, remaining: 12 }, error: null });

    await expect(parallelizeRecipe(INPUT)).resolves.toEqual({ result, remaining: 12 });
    expect(invoke).toHaveBeenCalledWith('ai', {
      body: { action: 'parallelize', input: INPUT },
      headers: { 'x-install-id': expect.any(String) },
    });
  });

  it('treats a reply outside the schema as an invalid answer', async () => {
    withInvoke({ data: { result: { recipe: {} }, remaining: 1 }, error: null });

    expect((await failureOf(parallelizeRecipe(INPUT))).code).toBe('invalid_answer');
  });

  it('passes the paywall and the limit through with the day’s limit', async () => {
    withInvoke({ data: null, error: httpError(402, { error: 'subscription_required' }) });
    expect((await failureOf(parallelizeRecipe(INPUT))).code).toBe('subscription_required');

    withInvoke({ data: null, error: httpError(429, { error: 'limit_reached', limit: 50 }) });
    const spent = await failureOf(parallelizeRecipe(INPUT));
    expect(spent).toMatchObject({ code: 'limit_reached', limit: 50 });
  });

  it('reports offline when the request does not reach the server', async () => {
    withInvoke({ data: null, error: new FunctionsFetchError(new Error('Network request failed')) });

    expect((await failureOf(parallelizeRecipe(INPUT))).code).toBe('offline');
  });

  it('falls back to unavailable for an unknown error body', async () => {
    withInvoke({ data: null, error: httpError(500, { message: 'boom' }) });

    expect((await failureOf(parallelizeRecipe(INPUT))).code).toBe('unavailable');
  });
});

const GENERATE: GenerateRequest = { locale: 'uk', prompt: 'суп', chips: [], products: [] };

describe('generateRecipe', () => {
  it('sends the generate action and parses the recipe', async () => {
    const result = mockGenerate(GENERATE, { recipeId: 'r1', authorId: 'u1' });
    const invoke = withInvoke({ data: { result, remaining: 3 }, error: null });

    await expect(generateRecipe(GENERATE)).resolves.toEqual({ result, remaining: 3 });
    expect(invoke).toHaveBeenCalledWith('ai', {
      body: { action: 'generate', input: GENERATE },
      headers: { 'x-install-id': expect.any(String) },
    });
  });

  it('reports a cancelled wait as cancelled, not as a failure of the server', async () => {
    const controller = new AbortController();
    const invoke = jest.fn().mockImplementation(async () => {
      controller.abort();
      return { data: null, error: new FunctionsFetchError(new Error('aborted')) };
    });
    jest
      .mocked(getSupabase)
      .mockReturnValue({ functions: { invoke } } as unknown as ReturnType<typeof getSupabase>);

    expect((await failureOf(generateRecipe(GENERATE, { signal: controller.signal }))).code).toBe(
      'cancelled',
    );
  });

  it('E6 · sends the request id, and «Скасувати» names it to give the action back', async () => {
    const invoke = jest.fn().mockResolvedValue({ data: { refunded: true }, error: null });
    jest
      .mocked(getSupabase)
      .mockReturnValue({ functions: { invoke } } as unknown as ReturnType<typeof getSupabase>);

    cancelGeneration('0b5c2c55-8d3e-4d4f-9a51-6f1f2b3c4d5e');
    // Nobody waits for it; the call goes out once the App Check token is read.
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(invoke).toHaveBeenCalledWith('ai', {
      body: { action: 'cancel', input: { requestId: '0b5c2c55-8d3e-4d4f-9a51-6f1f2b3c4d5e' } },
      headers: { 'x-install-id': expect.any(String) },
    });
  });
});

describe('translateRecipe', () => {
  it('sends the translate action and parses the words', async () => {
    const parsed = parseRecipe(REFERENCE_RECIPES[0]);
    if (!parsed.ok) throw new Error(parsed.error);
    const input = { recipe: parsed.recipe, target: 'de' as const };
    const translation = copyTranslation(parsed.recipe, 'de');
    const invoke = withInvoke({ data: { translation, remaining: 9 }, error: null });

    await expect(translateRecipe(input)).resolves.toEqual({ translation, remaining: 9 });
    expect(invoke).toHaveBeenCalledWith('ai', {
      body: { action: 'translate', input },
      headers: { 'x-install-id': expect.any(String) },
    });
  });
});

describe('recognizeProducts', () => {
  const PHOTO = {
    image: { mimeType: 'image/jpeg' as const, data: 'aGVsbG8=' },
    locale: 'uk' as const,
  };

  it('C4 · answers from the catalogue in a development build without a project', async () => {
    jest.useFakeTimers();
    const pending = recognizeProducts(PHOTO);
    await jest.runAllTimersAsync();

    await expect(pending).resolves.toEqual({
      productIds: ['egg', 'milk', 'tomato'],
      remaining: 19,
    });
  });

  it('C4 · sends the photo with the installation id and parses the ids', async () => {
    const invoke = withInvoke({ data: { productIds: ['egg'], remaining: 18 }, error: null });

    await expect(recognizeProducts(PHOTO)).resolves.toEqual({ productIds: ['egg'], remaining: 18 });
    expect(invoke).toHaveBeenCalledWith('ai', {
      body: { action: 'recognize', input: PHOTO },
      headers: { 'x-install-id': expect.stringMatching(/^[0-9a-f-]{36}$/) },
    });
  });

  it('5.5 · sends the App Check token once App Check runs', async () => {
    const { startAppCheck } = jest.requireActual<typeof import('~/shared/services/appCheck')>(
      '~/shared/services/appCheck',
    );
    startAppCheck();
    const invoke = withInvoke({ data: { productIds: ['egg'], remaining: 18 }, error: null });

    await recognizeProducts(PHOTO);
    expect(invoke).toHaveBeenCalledWith('ai', {
      body: { action: 'recognize', input: PHOTO },
      headers: {
        'x-install-id': expect.stringMatching(/^[0-9a-f-]{36}$/),
        'X-Firebase-AppCheck': 'app-check-token',
      },
    });
  });

  it('C4 · reports the daily limit of the import group', async () => {
    withInvoke({ data: null, error: httpError(429, { error: 'limit_reached', limit: 20 }) });

    const failure = await failureOf(recognizeProducts(PHOTO));
    expect(failure.code).toBe('limit_reached');
    expect(failure.limit).toBe(20);
  });
});
