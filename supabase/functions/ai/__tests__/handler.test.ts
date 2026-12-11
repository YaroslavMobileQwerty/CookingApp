import {
  aiJobReplySchema,
  generateReplySchema,
  parallelizeReplySchema,
  recognizeReplySchema,
  translateReplySchema,
} from '~/domain/ai/contract';
import { parseRecipe } from '~/domain/recipe/schema';
import { copyTranslation } from '~/domain/recipe/translation';
import type { Recipe } from '~/domain/recipe/types';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

import { type AiDeps, handleAiRequest, type JobEnd } from '../handler';
import { parallelizeAnswerSchema } from '../parallelize';
import { createProvider, type ModelProvider, type ParallelizeTask } from '../provider';

const TEXT_REQUEST = {
  action: 'parallelize',
  input: { kind: 'text', locale: 'uk', text: 'Яйця\nЗакип’ятити воду\nВарити яйця 8 хв' },
};

const CATALOGUE = [
  { id: 'egg', name: 'Яйце' },
  { id: 'milk', name: 'Молоко' },
  { id: 'tomato', name: 'Помідор' },
  { id: 'onion', name: 'Цибуля' },
];

const PHOTO_REQUEST = {
  action: 'recognize',
  input: { image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' }, locale: 'uk' },
};

const PDF_TEXT = 'Омлет\nЯйця 3 шт\nМолоко 50 мл\nЗбити яйця з молоком\nСмажити 5 хв';
const PDF_REQUEST = { action: 'pdf_read', input: { locale: 'uk', pdf: 'JVBERi0xLjQK' } };
const JOB_ID = '7d0c8f1e-2b3a-4c5d-8e9f-0a1b2c3d4e5f';

const INSTALL_ID = '0b5c2c55-8d3e-4d4f-9a51-6f1f2b3c4d5e';

const makeDeps = (
  overrides: Partial<AiDeps> = {},
): AiDeps & {
  released: string[];
  releasedDevice: string[];
  ends: JobEnd[];
  pushes: string[];
  settle: () => Promise<void>;
} => {
  const released: string[] = [];
  const releasedDevice: string[] = [];
  const ends: JobEnd[] = [];
  const pushes: string[] = [];
  const work: Promise<unknown>[] = [];
  return {
    released,
    releasedDevice,
    ends,
    pushes,
    settle: async () => {
      await Promise.all(work);
    },
    createJob: async () => JOB_ID,
    finishJob: async (_jobId, end) => {
      ends.push(end);
    },
    notifyJob: async (_userId, _jobId, kind) => {
      pushes.push(kind);
    },
    background: promise => {
      work.push(promise);
    },
    userFromToken: async token => (token === 'good' ? 'u1' : null),
    provider: async () => createProvider('mock'),
    consume: async () => ({ allowed: true, limit: 50, remaining: 49 }),
    consumeRequest: async () => ({ allowed: true, limit: 50, remaining: 49 }),
    release: async (_userId, bucket) => {
      released.push(bucket);
    },
    refund: async () => ({ refunded: true }),
    serverRecipe: async () => null,
    storedTranslation: async () => null,
    saveTranslation: async () => undefined,
    catalogue: async () => CATALOGUE,
    consumeDevice: async () => ({ allowed: true }),
    releaseDevice: async (_installId, bucket) => {
      releasedDevice.push(bucket);
    },
    pdfText: async () => PDF_TEXT,
    newId: () => 'r-new',
    logError: jest.fn(),
    ...overrides,
  };
};

const fixedProvider = (answer: unknown): ModelProvider => ({
  id: 'fixed',
  generateJson: jest.fn().mockResolvedValue(answer),
});

describe('handleAiRequest', () => {
  it('lays out a recipe and reports what is left today', async () => {
    const reply = await handleAiRequest('Bearer good', TEXT_REQUEST, makeDeps());

    expect(reply.status).toBe(200);
    const parsed = parallelizeReplySchema.parse(reply.body);
    expect(parsed.remaining).toBe(49);
    expect(parsed.result.recipe).toMatchObject({ id: 'r-new', authorId: 'u1', title: 'Яйця' });
    expect(parsed.result.recipe.steps).toHaveLength(2);
  });

  it('needs a valid session', async () => {
    expect((await handleAiRequest(null, TEXT_REQUEST, makeDeps())).body).toEqual({
      error: 'unauthorized',
    });
    expect((await handleAiRequest('Bearer bad', TEXT_REQUEST, makeDeps())).status).toBe(401);
  });

  it('refuses a request outside the schema without spending the limit', async () => {
    const consume = jest.fn();
    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'parallelize', input: { kind: 'text', locale: 'xx', text: 'a' } },
      makeDeps({ consume }),
    );

    expect(reply).toEqual({ status: 400, body: { error: 'bad_request' } });
    expect(consume).not.toHaveBeenCalled();
  });

  it('is unavailable without a provider, before spending the limit', async () => {
    const consume = jest.fn();
    const reply = await handleAiRequest(
      'Bearer good',
      TEXT_REQUEST,
      makeDeps({ provider: async () => null, consume }),
    );

    expect(reply).toEqual({ status: 503, body: { error: 'unavailable' } });
    expect(consume).not.toHaveBeenCalled();
  });

  it('passes the paywall and the daily limit through', async () => {
    const noSubscription = await handleAiRequest(
      'Bearer good',
      TEXT_REQUEST,
      makeDeps({ consume: async () => ({ allowed: false, reason: 'subscription_required' }) }),
    );
    const spent = await handleAiRequest(
      'Bearer good',
      TEXT_REQUEST,
      makeDeps({ consume: async () => ({ allowed: false, reason: 'limit_reached', limit: 50 }) }),
    );

    expect(noSubscription).toEqual({ status: 402, body: { error: 'subscription_required' } });
    expect(spent).toEqual({ status: 429, body: { error: 'limit_reached', limit: 50 } });
  });

  it('spends the create bucket', async () => {
    const consume = jest.fn().mockResolvedValue({ allowed: true, limit: 50, remaining: 1 });

    await handleAiRequest('Bearer good', TEXT_REQUEST, makeDeps({ consume }));

    expect(consume).toHaveBeenCalledWith('u1', 'create');
  });

  it('retries an answer outside the schema once, then gives the action back', async () => {
    const provider = fixedProvider({ recipe: { title: 'half' }, uncertain: [] });
    const deps = makeDeps({ provider: async () => provider });

    const reply = await handleAiRequest('Bearer good', TEXT_REQUEST, deps);

    expect(reply).toEqual({ status: 502, body: { error: 'invalid_answer' } });
    expect(provider.generateJson).toHaveBeenCalledTimes(2);
    expect(deps.released).toEqual(['create']);
  });

  it('gives the action back when the provider fails', async () => {
    const provider: ModelProvider = {
      id: 'down',
      generateJson: jest.fn().mockRejectedValue(new Error('timeout')),
    };
    const deps = makeDeps({ provider: async () => provider });

    const reply = await handleAiRequest('Bearer good', TEXT_REQUEST, deps);

    expect(reply).toEqual({ status: 503, body: { error: 'unavailable' } });
    expect(deps.released).toEqual(['create']);
  });

  it('keeps ownership and source out of the model’s hands', async () => {
    const mock = createProvider('mock');
    if (!mock) throw new Error('mock provider missing');
    const task: ParallelizeTask = {
      name: 'parallelize',
      system: '',
      prompt: '',
      schema: {},
      input: { kind: 'text', locale: 'uk', text: 'Тост\nПідсмажити хліб 2 хв' },
      ids: { recipeId: 'x', authorId: 'x' },
    };
    const honest = await mock.generateJson(task);
    const forged = {
      ...(honest as object),
      recipe: {
        ...(honest as { recipe: object }).recipe,
        authorId: 'someone-else',
        source: { type: 'api' },
      },
    };
    const deps = makeDeps({ provider: async () => fixedProvider(forged) });

    const reply = await handleAiRequest('Bearer good', TEXT_REQUEST, deps);

    const parsed = parallelizeReplySchema.parse(reply.body);
    expect(parsed.result.recipe.authorId).toBe('u1');
    expect(parsed.result.recipe.source).toEqual({ type: 'manual' });
  });
});

describe('parallelizeAnswerSchema', () => {
  it('gives the provider a JSON schema with the recipe and the marks', () => {
    const schema = parallelizeAnswerSchema();

    expect(schema).toMatchObject({ type: 'object', required: ['recipe', 'uncertain'] });
  });
});

const GENERATE_REQUEST = {
  action: 'generate',
  input: {
    locale: 'uk',
    prompt: 'щось швидке з куркою',
    chips: ['quick', 'forFour'],
    products: ['курка', 'рис'],
  },
};

const REQUEST_ID = '0b5c2c55-8d3e-4d4f-9a51-6f1f2b3c4d5e';
const SERVER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const ownRecipe = (): Recipe => {
  const parsed = parseRecipe(REFERENCE_RECIPES[0]);
  if (!parsed.ok) throw new Error(parsed.error);
  return { ...parsed.recipe, id: 'r-own', authorId: 'u1' };
};

describe('handleAiRequest · generate', () => {
  it('writes a private AI recipe in the request language and spends the create bucket', async () => {
    const consume = jest.fn().mockResolvedValue({ allowed: true, limit: 50, remaining: 7 });

    const reply = await handleAiRequest('Bearer good', GENERATE_REQUEST, makeDeps({ consume }));

    expect(consume).toHaveBeenCalledWith('u1', 'create');
    const parsed = generateReplySchema.parse(reply.body);
    expect(parsed.remaining).toBe(7);
    expect(parsed.result.recipe).toMatchObject({
      id: 'r-new',
      authorId: 'u1',
      locale: 'uk',
      visibility: 'private',
      source: { type: 'ai' },
      servings: 4,
    });
    expect(parsed.result.recipe.ingredients.map(item => item.name)).toEqual(['Курка', 'Рис']);
  });

  it('E6 · a generation with an id spends through it; a cancelled one does not run', async () => {
    const consumeRequest = jest
      .fn()
      .mockResolvedValueOnce({ allowed: true, limit: 50, remaining: 7 })
      .mockResolvedValueOnce({ allowed: false, reason: 'cancelled' });
    const provider = fixedProvider(null);
    const deps = makeDeps({ consumeRequest });
    const request = { ...GENERATE_REQUEST, requestId: REQUEST_ID };

    expect((await handleAiRequest('Bearer good', request, deps)).status).toBe(200);
    expect(consumeRequest).toHaveBeenCalledWith('u1', 'create', REQUEST_ID);

    const cancelled = await handleAiRequest(
      'Bearer good',
      request,
      makeDeps({ consumeRequest, provider: async () => provider }),
    );
    expect(cancelled).toEqual({ status: 409, body: { error: 'cancelled' } });
    expect(provider.generateJson).not.toHaveBeenCalled();
  });

  it('E6 · «Скасувати» gives the action back without a provider', async () => {
    const refund = jest.fn().mockResolvedValue({ refunded: true });
    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'cancel', input: { requestId: REQUEST_ID } },
      makeDeps({ refund, provider: async () => null }),
    );

    expect(reply).toEqual({ status: 200, body: { refunded: true } });
    expect(refund).toHaveBeenCalledWith('u1', REQUEST_ID);
  });

  it('refuses a request with neither text nor products', async () => {
    const consume = jest.fn();
    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'generate', input: { locale: 'uk', prompt: '  ', chips: [], products: [] } },
      makeDeps({ consume }),
    );

    expect(reply.status).toBe(400);
    expect(consume).not.toHaveBeenCalled();
  });
});

describe('handleAiRequest · translate', () => {
  it('returns the words of the recipe in the target language', async () => {
    const recipe = ownRecipe();
    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'translate', input: { recipe, target: 'en' } },
      makeDeps(),
    );

    const parsed = translateReplySchema.parse(reply.body);
    expect(parsed.translation).toMatchObject({ recipeId: 'r-own', locale: 'en' });
  });

  it('retries a translation that lost a step, then gives the action back', async () => {
    const recipe = ownRecipe();
    const [first] = recipe.steps;
    if (!first) throw new Error('no steps');
    const words = copyTranslation(recipe, 'en');
    const { [first.id]: _lost, ...steps } = words.steps;
    const provider = fixedProvider({ ...words, steps });
    const deps = makeDeps({ provider: async () => provider });

    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'translate', input: { recipe, target: 'en' } },
      deps,
    );

    expect(reply).toEqual({ status: 502, body: { error: 'invalid_answer' } });
    expect(provider.generateJson).toHaveBeenCalledTimes(2);
    expect(deps.released).toEqual(['create']);
  });

  it('refuses to translate into the recipe’s own language', async () => {
    const recipe = ownRecipe();
    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'translate', input: { recipe, target: recipe.locale } },
      makeDeps(),
    );

    expect(reply.status).toBe(400);
  });

  it('D1 · a recipe on the server: its own words are translated, and the result is kept', async () => {
    const server = { ...ownRecipe(), id: SERVER_ID, title: 'Справжня назва' };
    const sent = { ...server, title: 'Підмінена назва' };
    const saveTranslation = jest.fn().mockResolvedValue(undefined);
    const mock = createProvider('mock');
    if (!mock) throw new Error('no mock provider');
    const generateJson = jest.fn(mock.generateJson);
    const provider: ModelProvider = { id: mock.id, generateJson };
    const deps = makeDeps({
      provider: async () => provider,
      serverRecipe: async () => ({ recipe: server, updatedAt: '2026-12-06T10:00:00Z' }),
      saveTranslation,
    });

    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'translate', input: { recipe: sent, target: 'en' } },
      deps,
    );

    expect(reply.status).toBe(200);
    const task = generateJson.mock.calls[0]?.[0] as { prompt: string };
    expect(task.prompt).toContain('Справжня назва');
    expect(task.prompt).not.toContain('Підмінена назва');
    expect(saveTranslation).toHaveBeenCalledWith(
      expect.objectContaining({ recipeId: SERVER_ID, locale: 'en' }),
    );
  });

  it('D1 · a kept translation newer than the recipe comes back free', async () => {
    const server = { ...ownRecipe(), id: SERVER_ID };
    const kept = copyTranslation(server, 'en');
    const consume = jest.fn();
    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'translate', input: { recipe: server, target: 'en' } },
      makeDeps({
        consume,
        serverRecipe: async () => ({ recipe: server, updatedAt: '2026-12-06T10:00:00Z' }),
        storedTranslation: async () => ({ translation: kept, updatedAt: '2026-12-06T11:00:00Z' }),
      }),
    );

    expect(reply).toEqual({ status: 200, body: { translation: kept } });
    expect(consume).not.toHaveBeenCalled();
    expect(translateReplySchema.parse(reply.body).remaining).toBeUndefined();
  });

  it('D1 · a kept translation older than the recipe is made again', async () => {
    const server = { ...ownRecipe(), id: SERVER_ID };
    const consume = jest.fn().mockResolvedValue({ allowed: true, limit: 50, remaining: 3 });
    const reply = await handleAiRequest(
      'Bearer good',
      { action: 'translate', input: { recipe: server, target: 'en' } },
      makeDeps({
        consume,
        serverRecipe: async () => ({ recipe: server, updatedAt: '2026-12-06T12:00:00Z' }),
        storedTranslation: async () => ({
          translation: copyTranslation(server, 'en'),
          updatedAt: '2026-12-06T11:00:00Z',
        }),
      }),
    );

    expect(translateReplySchema.parse(reply.body).remaining).toBe(3);
    expect(consume).toHaveBeenCalledWith('u1', 'create');
  });
});

describe('C4 · recognize', () => {
  it('answers with catalogue ids and spends the import limit', async () => {
    const consume = jest.fn(async () => ({ allowed: true as const, limit: 20, remaining: 19 }));
    const reply = await handleAiRequest('Bearer good', PHOTO_REQUEST, makeDeps({ consume }));

    expect(reply.status).toBe(200);
    expect(recognizeReplySchema.parse(reply.body)).toEqual({
      productIds: ['egg', 'milk', 'tomato'],
      remaining: 19,
    });
    expect(consume).toHaveBeenCalledWith('u1', 'import');
  });

  it('sends the photo to the model and keeps only known ids, once each', async () => {
    const provider = fixedProvider({ productIds: ['tomato', 'dragonfruit', 'tomato', 'egg'] });
    const reply = await handleAiRequest(
      'Bearer good',
      PHOTO_REQUEST,
      makeDeps({ provider: async () => provider }),
    );

    expect(reply.body).toEqual({ productIds: ['tomato', 'egg'], remaining: 49 });
    expect(provider.generateJson).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'recognize',
        images: [{ mimeType: 'image/jpeg', data: 'aGVsbG8=' }],
        prompt: expect.stringContaining('egg: Яйце'),
      }),
    );
  });

  it('asks again after an answer outside the schema, then gives the action back', async () => {
    const deps = makeDeps({ provider: async () => fixedProvider({ products: 'egg' }) });
    const reply = await handleAiRequest('Bearer good', PHOTO_REQUEST, deps, INSTALL_ID);

    expect(reply).toEqual({ status: 502, body: { error: 'invalid_answer' } });
    expect(deps.released).toEqual(['import']);
    expect(deps.releasedDevice).toEqual(['import']);
  });

  it('is unavailable without a catalogue, before spending anything', async () => {
    const consume = jest.fn();
    const reply = await handleAiRequest(
      'Bearer good',
      PHOTO_REQUEST,
      makeDeps({ consume, catalogue: async () => [] }),
    );

    expect(reply).toEqual({ status: 503, body: { error: 'unavailable' } });
    expect(consume).not.toHaveBeenCalled();
  });

  it('refuses a photo of an unsupported type', async () => {
    const reply = await handleAiRequest(
      'Bearer good',
      {
        action: 'recognize',
        input: { image: { mimeType: 'image/gif', data: 'aA==' }, locale: 'uk' },
      },
      makeDeps(),
    );

    expect(reply.status).toBe(400);
  });
});

describe('plan 5.5 · the limit per device', () => {
  it('counts the installation too, and its refusal spends nothing on the account', async () => {
    const consume = jest.fn();
    const consumeDevice = jest.fn(async () => ({ allowed: false as const, limit: 40 }));
    const reply = await handleAiRequest(
      'Bearer good',
      PHOTO_REQUEST,
      makeDeps({ consume, consumeDevice }),
      INSTALL_ID,
    );

    expect(reply).toEqual({ status: 429, body: { error: 'limit_reached', limit: 40 } });
    expect(consumeDevice).toHaveBeenCalledWith(INSTALL_ID, 'import');
    expect(consume).not.toHaveBeenCalled();
  });

  it('gives the device action back when the account refuses', async () => {
    const deps = makeDeps({
      consume: async () => ({ allowed: false, reason: 'subscription_required' }),
    });
    const reply = await handleAiRequest('Bearer good', TEXT_REQUEST, deps, INSTALL_ID);

    expect(reply.status).toBe(402);
    expect(deps.releasedDevice).toEqual(['create']);
  });

  it('applies only the account limit without a valid install id', async () => {
    const consumeDevice = jest.fn();
    const deps = makeDeps({ consumeDevice });

    expect((await handleAiRequest('Bearer good', TEXT_REQUEST, deps, 'not-an-id')).status).toBe(
      200,
    );
    expect((await handleAiRequest('Bearer good', TEXT_REQUEST, deps)).status).toBe(200);
    expect(consumeDevice).not.toHaveBeenCalled();
  });

  describe('E1 · «З PDF-файлу» in the background', () => {
    it('answers with a job at once and spends the import action', async () => {
      const consume = jest.fn().mockResolvedValue({ allowed: true, limit: 20, remaining: 12 });
      const deps = makeDeps({ consume, provider: async () => fixedProvider({ recipes: [] }) });
      const reply = await handleAiRequest('Bearer good', PDF_REQUEST, deps);

      expect(reply.status).toBe(202);
      expect(aiJobReplySchema.parse(reply.body)).toEqual({ jobId: JOB_ID });
      expect(consume).toHaveBeenCalledWith('u1', 'import');
    });

    it('one recipe in the file is laid out in the same job, and a push says it is ready', async () => {
      const consume = jest.fn().mockResolvedValue({ allowed: true, limit: 20, remaining: 12 });
      const deps = makeDeps({ consume });
      await handleAiRequest('Bearer good', PDF_REQUEST, deps);
      await deps.settle();

      expect(consume.mock.calls).toEqual([
        ['u1', 'import'],
        ['u1', 'create'],
      ]);
      const [end] = deps.ends;
      expect(end?.status).toBe('done');
      if (end?.status !== 'done' || end.result.stage !== 'laid_out')
        throw new Error('not laid out');
      expect(end.result.recipes).toHaveLength(1);
      expect(end.result.recipes[0]?.recipe.authorId).toBe('u1');
      expect(deps.pushes).toEqual(['ready_one']);
    });

    it('cuts a cookbook into its recipes and waits for the ticks', async () => {
      const book = [
        'Зміст',
        'Омлет',
        'Яйця 3 шт, молоко 50 мл',
        'Збити й смажити 5 хв на маслі',
        'Гречка',
        'Гречка 200 г, вода 400 мл',
        'Варити 15 хв під кришкою на малому вогні',
      ].join('\n');
      const provider = fixedProvider({
        recipes: [
          { title: 'Омлет', firstLine: 2, lastLine: 4 },
          { title: 'Гречка', firstLine: 5, lastLine: 99 },
        ],
      });
      const deps = makeDeps({ pdfText: async () => book, provider: async () => provider });
      await handleAiRequest('Bearer good', PDF_REQUEST, deps);
      await deps.settle();

      const [end] = deps.ends;
      if (end?.status !== 'done' || end.result.stage !== 'found') throw new Error('not found');
      expect(end.result.recipes.map(recipe => recipe.title)).toEqual(['Омлет', 'Гречка']);
      expect(end.result.recipes[0]?.text.startsWith('Омлет\nЯйця')).toBe(true);
      expect(end.result.recipes[1]?.text.endsWith('малому вогні')).toBe(true);
      expect(deps.pushes).toEqual(['found']);
    });

    it('a file where the model finds no recipe fails the job and gives the action back', async () => {
      const deps = makeDeps({ provider: async () => fixedProvider({ recipes: [] }) });
      await handleAiRequest('Bearer good', PDF_REQUEST, deps, INSTALL_ID);
      await deps.settle();

      expect(deps.ends).toEqual([{ status: 'failed', error: 'no_text' }]);
      expect(deps.released).toEqual(['import']);
      expect(deps.releasedDevice).toEqual(['import']);
      expect(deps.pushes).toEqual(['failed']);
    });

    it('refuses a file with no text before spending anything or making a job', async () => {
      const consume = jest.fn();
      const createJob = jest.fn();
      const scan = await handleAiRequest(
        'Bearer good',
        PDF_REQUEST,
        makeDeps({ consume, createJob, pdfText: async () => '  \n ' }),
      );
      const broken = await handleAiRequest(
        'Bearer good',
        PDF_REQUEST,
        makeDeps({ consume, createJob, pdfText: () => Promise.reject(new Error('bad xref')) }),
      );

      expect(scan).toEqual({ status: 422, body: { error: 'no_text' } });
      expect(broken).toEqual({ status: 422, body: { error: 'no_text' } });
      expect(consume).not.toHaveBeenCalled();
      expect(createJob).not.toHaveBeenCalled();
    });

    it('without a subscription the reply says so and no job is made', async () => {
      const createJob = jest.fn();
      const reply = await handleAiRequest(
        'Bearer good',
        PDF_REQUEST,
        makeDeps({
          createJob,
          consume: async () => ({ allowed: false, reason: 'subscription_required' }),
        }),
      );

      expect(reply).toEqual({ status: 402, body: { error: 'subscription_required' } });
      expect(createJob).not.toHaveBeenCalled();
    });

    it('a job row that cannot be made gives the action back', async () => {
      const deps = makeDeps({ createJob: () => Promise.reject(new Error('db down')) });
      const reply = await handleAiRequest('Bearer good', PDF_REQUEST, deps);

      expect(reply).toEqual({ status: 503, body: { error: 'unavailable' } });
      expect(deps.released).toEqual(['import']);
    });

    it('lays the ticked recipes out side by side, as many as the limit allows', async () => {
      const consume = jest
        .fn()
        .mockResolvedValueOnce({ allowed: true, limit: 50, remaining: 1 })
        .mockResolvedValueOnce({ allowed: true, limit: 50, remaining: 0 })
        .mockResolvedValue({ allowed: false, reason: 'limit_reached', limit: 50 });
      const deps = makeDeps({ consume });
      const recipes = [
        { title: 'Омлет', text: PDF_TEXT },
        { title: 'Омлет 2', text: PDF_TEXT },
        { title: 'Омлет 3', text: PDF_TEXT },
      ];
      const reply = await handleAiRequest(
        'Bearer good',
        { action: 'pdf_layout', input: { locale: 'uk', recipes } },
        deps,
      );
      await deps.settle();

      expect(reply.status).toBe(202);
      const [end] = deps.ends;
      if (end?.status !== 'done' || end.result.stage !== 'laid_out')
        throw new Error('not laid out');
      expect(end.result.recipes).toHaveLength(2);
      expect(end.result.limited).toBe(1);
      expect(deps.pushes).toEqual(['ready_many']);
    });

    it('no action left at all: the limit comes back at once', async () => {
      const reply = await handleAiRequest(
        'Bearer good',
        {
          action: 'pdf_layout',
          input: { locale: 'uk', recipes: [{ title: 'Омлет', text: PDF_TEXT }] },
        },
        makeDeps({ consume: async () => ({ allowed: false, reason: 'limit_reached', limit: 50 }) }),
      );

      expect(reply).toEqual({ status: 429, body: { error: 'limit_reached', limit: 50 } });
    });

    it('a recipe the model fails on gives its action back; none laid out fails the job', async () => {
      const provider = fixedProvider({ nonsense: true });
      const deps = makeDeps({ provider: async () => provider });
      await handleAiRequest(
        'Bearer good',
        {
          action: 'pdf_layout',
          input: { locale: 'uk', recipes: [{ title: 'Омлет', text: PDF_TEXT }] },
        },
        deps,
      );
      await deps.settle();

      expect(deps.ends).toEqual([{ status: 'failed', error: 'invalid_answer' }]);
      expect(deps.released).toEqual(['create']);
      expect(deps.pushes).toEqual(['failed']);
    });

    it('refuses something that is not base64 as a bad request', async () => {
      const reply = await handleAiRequest(
        'Bearer good',
        { action: 'pdf_read', input: { locale: 'uk', pdf: 'not base64!' } },
        makeDeps(),
      );
      expect(reply.status).toBe(400);
    });
  });
});
