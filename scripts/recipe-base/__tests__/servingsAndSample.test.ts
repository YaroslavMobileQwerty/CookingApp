import type { Recipe } from '~/domain/recipe/types';

import { createProvider } from '../../../supabase/functions/ai/provider';
import { runParallelize } from '../../../supabase/functions/ai/parallelize';
import { type Parallelizer, decompose } from '../decompose';
import type { PipelineRecord } from '../record';
import { ownerSample, ownerSheet, sampleCount, selectForReview } from '../review';

const linear: Recipe = {
  id: '00000000-0000-5000-8000-000000000001',
  authorId: '00000000-0000-0000-0000-000000000000',
  title: 'Kartoffelpüree',
  description: '',
  servings: 4,
  tags: [],
  visibility: 'public',
  locale: 'de',
  source: { type: 'manual' },
  ingredients: [
    { id: 'i1', name: 'Kartoffeln', amount: 1, unit: 'kg', optional: false },
    { id: 'i2', name: 'Milch', amount: 200, unit: 'ml', optional: false },
    { id: 'i3', name: 'Salz', amount: null, unit: 'toTaste', optional: false },
  ],
  tracks: [{ id: 't1', kind: 'other', label: 'Haupt' }],
  steps: [
    {
      id: 's1',
      trackId: 't1',
      title: 'Kochen',
      text: 'Kartoffeln kochen.',
      process: 'other',
      attention: 'active',
      dependsOn: [],
      ingredientIds: [],
    },
  ],
};

const model = createProvider('mock')!;
const parallelize: Parallelizer = (recipe, options) =>
  runParallelize({ kind: 'recipe', recipe, ...options }, model, {
    recipeId: recipe.id,
    authorId: recipe.authorId,
  });

describe('servings the source does not give (Т50)', () => {
  it('keeps the source servings when they are known', async () => {
    const result = await decompose(linear, parallelize);
    expect(result.recipe.servings).toBe(4);
    expect(result.doubts.find(doubt => doubt.kind === 'servingsEstimated')).toBeUndefined();
  });

  it('takes the estimate from the amounts and leaves a doubt for the reviewer', async () => {
    const result = await decompose(linear, parallelize, { servingsUnknown: true });
    // 1 kg + 200 ml over a 300 g portion.
    expect(result.recipe.servings).toBe(4);
    expect(result.doubts).toContainEqual({
      stage: 'decompose',
      kind: 'servingsEstimated',
      detail: '4',
    });

    const small = await decompose(
      { ...linear, ingredients: [{ ...linear.ingredients[1]!, amount: 300 }] },
      parallelize,
      { servingsUnknown: true },
    );
    expect(small.recipe.servings).toBe(1);
  });
});

const record = (id: string, doubted = false): PipelineRecord => ({
  id,
  raw: {} as PipelineRecord['raw'],
  decomposed: { recipe: linear, uncertain: [], provider: 'mock' },
  doubts: doubted ? [{ stage: 'normalize', kind: 'servingsMissing' }] : [],
  errors: [],
});

describe('review sample (Т49)', () => {
  it('reads 10 % of the clean recipes, rounded up', () => {
    expect(sampleCount(40, { percent: 10 })).toBe(4);
    expect(sampleCount(41, { percent: 10 })).toBe(5);
    expect(sampleCount(0, { percent: 10 })).toBe(0);
    expect(sampleCount(40, { count: 3 })).toBe(3);
  });

  it('always sends doubted recipes and samples the rest', () => {
    const records = [
      record('doubted', true),
      ...Array.from({ length: 20 }, (_, i) => record(`c${i}`)),
    ];
    const selection = selectForReview(records, { percent: 10 }, 1);
    expect(selection.pending).toContain('doubted');
    expect(selection.pending).toHaveLength(3);
    expect(selection.skipped).toHaveLength(18);
  });

  it('draws the owner spot check from approved recipes only, the same for the same seed', () => {
    const at = '2026-12-06T00:00:00Z';
    const records = [
      ...Array.from({ length: 30 }, (_, i) => ({
        ...record(`a${i}`),
        review: { status: 'approved' as const, at },
      })),
      { ...record('r'), review: { status: 'rejected' as const, at } },
      { ...record('s'), review: { status: 'skipped' as const, at } },
    ].map(item => ({
      ...item,
      raw: {
        pageTitle: item.id,
        pageUrl: 'https://x',
        ingredients: [],
      } as unknown as PipelineRecord['raw'],
    }));
    const picked = ownerSample(records, { percent: 10 }, 7);
    expect(picked).toHaveLength(3);
    expect(picked.every(item => item.id.startsWith('a'))).toBe(true);
    expect(ownerSample(records, { percent: 10 }, 7).map(item => item.id)).toEqual(
      picked.map(item => item.id),
    );
    expect(ownerSheet(picked)).toContain(`id \`${picked[0]!.id}\``);
  });
});
