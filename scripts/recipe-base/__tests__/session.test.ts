import type { Recipe } from '~/domain/recipe/types';

import type { BaseStore } from '../load';
import { runDecompose, runLoad, runTranslate } from '../pipeline';
import type { CatalogProduct } from '../products';
import { newRecord, type PipelineRecord } from '../record';
import {
  type AnswerFiles,
  NoAnswerError,
  SESSION_PROVIDER,
  answerPath,
  checkDecomposeAnswer,
  checkTranslateAnswers,
  decomposeTask,
  hasDecomposeAnswer,
  mergeCatalog,
  sessionFolders,
  sessionParallelizer,
  sessionProvider,
  sessionTranslator,
  translateTasks,
} from '../session';
import { memoryWorkStore } from '../workStore';

const folders = sessionFolders('/work');

const memoryFiles = (files: Record<string, unknown>): AnswerFiles => ({
  read: async path => files[path],
});

const linear: Recipe = {
  id: '00000000-0000-5000-8000-0000000000aa',
  authorId: '00000000-0000-0000-0000-000000000000',
  title: 'Pasta with tomato sauce',
  description: '',
  coverPhoto: 'Pasta.jpg',
  servings: 2,
  tags: [],
  visibility: 'public',
  locale: 'en',
  source: {
    type: 'api',
    provider: 'wikibooks',
    license: 'CC BY-SA 4.0',
    attribution: 'Wikibooks Cookbook',
  },
  ingredients: [
    { id: 'i1', productId: 'pasta', name: 'spaghetti', amount: 200, unit: 'g', optional: false },
    { id: 'i2', name: 'tomatoes', amount: 400, unit: 'g', optional: false },
    { id: 'i3', name: 'salt', amount: null, unit: 'toTaste', optional: false },
  ],
  tracks: [{ id: 't1', kind: 'other', label: 'Kitchen' }],
  steps: [
    {
      id: 's1',
      trackId: 't1',
      title: 'Boil the pasta',
      text: 'Boil the spaghetti in salted water for 10 minutes.',
      process: 'other',
      attention: 'active',
      dependsOn: [],
      ingredientIds: [],
    },
    {
      id: 's2',
      trackId: 't1',
      title: 'Cook the sauce',
      text: 'Simmer the tomatoes with salt.',
      process: 'other',
      attention: 'active',
      dependsOn: ['s1'],
      ingredientIds: [],
    },
  ],
};

const plan = {
  description: 'Spaghetti with a quick tomato sauce.',
  tracks: [
    { id: 't1', kind: 'pot', label: 'Pot' },
    { id: 't2', kind: 'pan', label: 'Pan' },
  ],
  steps: [
    {
      ...linear.steps[0],
      trackId: 't1',
      process: 'boil',
      attention: 'passive',
      durationSec: 600,
      timerLabel: 'spaghetti',
      ingredientIds: ['i1', 'i3'],
    },
    {
      ...linear.steps[1],
      trackId: 't2',
      process: 'simmer',
      attention: 'passive',
      durationSec: 600,
      timerLabel: 'sauce',
      dependsOn: [],
      ingredientIds: ['i2', 'i3'],
    },
  ],
  uncertain: [{ stepId: 's2', field: 'duration', note: 'the source gives no time' }],
};

const record = (): PipelineRecord => ({
  ...newRecord({
    sourceId: 'wikibooks',
    pageTitle: 'Cookbook:Pasta',
    pageUrl: 'https://en.wikibooks.org/wiki/Cookbook:Pasta',
    locale: 'en',
    title: linear.title,
    image: 'Pasta.jpg',
    ingredients: [{ line: '200 g spaghetti' }, { line: '400 g tomatoes' }, { line: 'salt' }],
    steps: linear.steps.map(step => ({ text: step.text })),
    categories: [],
  }),
  id: linear.id,
  normalized: linear,
});

const translation = (overrides: Record<string, unknown> = {}) => ({
  title: 'Паста з томатним соусом',
  description: 'Спагеті зі швидким томатним соусом.',
  attribution: 'Вікіпідручник «Кулінарна книга»',
  ingredients: { i1: { name: 'спагеті' }, i2: { name: 'помідори' }, i3: { name: 'сіль' } },
  tracks: { t1: 'Каструля', t2: 'Сковорідка' },
  steps: {
    s1: {
      title: 'Варимо пасту',
      text: 'Вари спагеті в підсоленій воді 10 хвилин.',
      timerLabel: 'спагеті',
    },
    s2: { title: 'Готуємо соус', text: 'Тушкуй помідори із сіллю.', timerLabel: 'соус' },
  },
  ...overrides,
});

describe('claude-session provider', () => {
  it('reads a plan through the same checks a model answer passes', async () => {
    const files = memoryFiles({ [answerPath(folders, 'decompose', linear.id)]: plan });
    const check = await checkDecomposeAnswer(record(), sessionProvider(folders, files));
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.result.recipe.tracks).toHaveLength(2);
    expect(check.result.recipe.ingredients).toEqual(linear.ingredients);
    expect(check.result.recipe.description).toBe(plan.description);
    expect(check.result.uncertain).toEqual(plan.uncertain);
  });

  it('keeps a passive step without a duration as an unsure active step, as for a model', async () => {
    const untimed = {
      ...plan,
      steps: [{ ...plan.steps[0], durationSec: undefined }, plan.steps[1]],
    };
    const files = memoryFiles({ [answerPath(folders, 'decompose', linear.id)]: untimed });
    const check = await checkDecomposeAnswer(record(), sessionProvider(folders, files));
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    const stepId = check.result.recipe.steps[0]?.id;
    expect(check.result.recipe.steps[0]?.attention).toBe('active');
    expect(check.result.uncertain).toContainEqual({ stepId, field: 'attention' });
  });

  it('names a timer without a label after its step, as for a model answer', async () => {
    const unlabelled = {
      ...plan,
      steps: [{ ...plan.steps[0], timerLabel: undefined }, plan.steps[1]],
    };
    const files = memoryFiles({ [answerPath(folders, 'decompose', linear.id)]: unlabelled });
    const check = await checkDecomposeAnswer(record(), sessionProvider(folders, files));
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.result.recipe.steps[0]?.timerLabel).toBe(plan.steps[0]?.title);
  });

  it('refuses a plan that drops a step or changes an ingredient', async () => {
    const dropped = { ...plan, steps: [{ ...plan.steps[0] }] };
    const changed = {
      ...plan,
      ingredients: [{ ...linear.ingredients[0], amount: 300 }, ...linear.ingredients.slice(1)],
    };
    for (const answer of [dropped, changed]) {
      const files = memoryFiles({ [answerPath(folders, 'decompose', linear.id)]: answer });
      const check = await checkDecomposeAnswer(record(), sessionProvider(folders, files));
      expect(check.ok).toBe(false);
    }
  });

  it('says when there is no answer yet, and the run skips such recipes', async () => {
    const provider = sessionProvider(folders, memoryFiles({}));
    await expect(sessionParallelizer(provider)(linear)).rejects.toBeInstanceOf(NoAnswerError);
    const store = memoryWorkStore([record()]);
    const done = await runDecompose(
      store,
      sessionParallelizer(provider),
      SESSION_PROVIDER,
      { info: jest.fn() },
      item => hasDecomposeAnswer(folders, item.id, memoryFiles({})),
    );
    expect(done).toBe(0);
    expect(store.records.get(linear.id)!.errors).toEqual([]);
  });

  it('records the provider as claude-session and the load does not refuse it', async () => {
    const files = memoryFiles({
      [answerPath(folders, 'decompose', linear.id)]: plan,
      [answerPath(folders, 'translate', linear.id, 'uk')]: translation(),
      [answerPath(folders, 'translate', linear.id, 'de')]: translation({
        title: 'Pasta mit Tomatensoße',
      }),
      [answerPath(folders, 'translate', linear.id, 'pt')]: translation({
        title: 'Massa com molho de tomate',
      }),
    });
    const provider = sessionProvider(folders, files);
    const store = memoryWorkStore([record()]);
    const log = { info: jest.fn() };
    await runDecompose(store, sessionParallelizer(provider), SESSION_PROVIDER, log);
    const decomposed = store.records.get(linear.id)!;
    expect(decomposed.decomposed?.provider).toBe(SESSION_PROVIDER);
    await store.save({
      ...decomposed,
      review: { status: 'approved', at: 'now' },
      media: { cover: { file: `base/${linear.id}/cover.jpg` }, steps: {}, dropped: [] },
    });
    await runTranslate(store, sessionTranslator(provider), log);
    const translated = store.records.get(linear.id)!;
    expect(Object.keys(translated.translations ?? {}).sort()).toEqual(['de', 'pt', 'uk']);
    expect(translated.translations?.uk?.provider).toBe(SESSION_PROVIDER);
    expect(translated.translations?.uk?.translation.locale).toBe('uk');

    const saveRecipe = jest.fn<
      ReturnType<BaseStore['saveRecipe']>,
      Parameters<BaseStore['saveRecipe']>
    >(async () => undefined);
    const result = await runLoad(
      store,
      { saveProducts: async () => undefined, saveRecipe },
      { refusedProviders: ['mock'] },
      log,
    );
    expect(result.loaded).toBe(1);
    expect(saveRecipe.mock.calls[0]![1]).toHaveLength(3);
  });

  it('refuses a translation that changes a number or misses a step', async () => {
    const recipe = { ...linear, ...plan, uncertain: undefined } as unknown as Recipe;
    const files = memoryFiles({
      [answerPath(folders, 'translate', linear.id, 'uk')]: translation({
        steps: {
          ...translation().steps,
          s1: { title: 'Варимо', text: 'Вари 12 хвилин.', timerLabel: 'паста' },
        },
      }),
      [answerPath(folders, 'translate', linear.id, 'de')]: translation({
        steps: { s1: translation().steps.s1 },
      }),
      [answerPath(folders, 'translate', linear.id, 'pt')]: translation(),
    });
    const problems = await checkTranslateAnswers(recipe, sessionProvider(folders, files));
    expect(Object.keys(problems).sort()).toEqual(['de', 'uk']);
  });
});

describe('session tasks', () => {
  it('writes the linear recipe with the source lines and the answer path', () => {
    const task = decomposeTask(
      { ...record(), doubts: [{ stage: 'normalize', kind: 'servingsMissing' }] },
      folders,
    );
    expect(task?.servingsUnknown).toBe(true);
    expect(task?.answer).toBe('/work/answers/decompose/00000000-0000-5000-8000-0000000000aa.json');
    expect(task?.source.ingredientLines).toEqual(['200 g spaghetti', '400 g tomatoes', 'salt']);
  });

  it('gives the catalogue name of each linked product in the target language', () => {
    const catalog: CatalogProduct[] = [
      {
        id: 'pasta',
        department: 'grocery',
        default_unit: 'g',
        names: {
          uk: { name: 'Макарони', aliases: [] },
          en: { name: 'Pasta', aliases: [] },
          de: { name: 'Nudeln', aliases: [] },
          pt: { name: 'Macarrão', aliases: [] },
        },
      },
    ];
    const tasks = translateTasks(
      { ...record(), decomposed: { recipe: linear, uncertain: [], provider: SESSION_PROVIDER } },
      catalog,
      folders,
    );
    expect(tasks.map(task => task.target)).toEqual(['uk', 'de', 'pt']);
    expect(tasks[0]!.productNames).toEqual({ i1: 'Макарони' });
  });
});

describe('mergeCatalog', () => {
  const names = (word: string) => ({
    uk: { name: `${word} uk`, aliases: [] },
    en: { name: word, aliases: [] },
    de: { name: `${word} de`, aliases: [] },
    pt: { name: `${word} pt`, aliases: [] },
  });

  it('adds new products and new aliases of known ones', () => {
    const known: CatalogProduct[] = [
      { id: 'onion', department: 'produce', default_unit: 'pcs', names: names('onion') },
    ];
    const merged = mergeCatalog(known, [
      {
        id: 'onion',
        department: 'produce',
        default_unit: 'g',
        names: { en: { name: 'onion', aliases: ['onions', 'red onion'] } },
      },
      { id: 'flour', department: 'grocery', default_unit: 'g', names: names('flour') },
    ]);
    expect(merged.problems).toEqual([]);
    expect(merged.catalog.map(product => product.id)).toEqual(['onion', 'flour']);
    expect(merged.catalog[0]!.names.en!.aliases).toEqual(['onions', 'red onion']);
    // A known product keeps the unit it has; a new one comes with its own.
    expect(merged.catalog.map(product => product.default_unit)).toEqual(['pcs', 'g']);
    expect(known[0]!.names.en!.aliases).toEqual([]);
  });

  it('refuses a department outside the decided list and a product without every language', () => {
    const merged = mergeCatalog(
      [],
      [
        { id: 'tofu', department: 'vegan', default_unit: 'g', names: names('tofu') },
        {
          id: 'leek',
          department: 'produce',
          default_unit: 'pcs',
          names: { en: { name: 'leek', aliases: [] } },
        },
      ],
    );
    expect(merged.problems).toEqual([
      'tofu: department «vegan»',
      'leek: no uk name',
      'leek: no de name',
      'leek: no pt name',
    ]);
  });
});
