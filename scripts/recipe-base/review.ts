import type { Recipe } from '~/domain/recipe/types';

import type { PipelineRecord } from './record';

// Stage 4: a person checks the layout. The plan asks for the whole reference set and a sample of
// the base; the review tool's form is not agreed yet (Т48, docs/owner-questions.md), so for now the
// pipeline writes a Markdown sheet per batch and decisions are made with
// `review approve|reject <id>`.

// A deterministic pseudo-random order, so the same seed picks the same sample.
const seeded = (seed: number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
};

export interface Selection {
  pending: string[];
  skipped: string[];
}

// How many clean recipes a person reads: a share of them by default (10 %, decided 06.12.2026,
// Т49), or an exact number.
export type ReviewSample = { percent: number } | { count: number };
export const REVIEW_SAMPLE_PERCENT = 10;

export const sampleCount = (clean: number, sample: ReviewSample): number =>
  'count' in sample
    ? Math.max(0, Math.floor(sample.count))
    : Math.ceil((clean * Math.max(0, sample.percent)) / 100);

// Recipes the stages had doubts about always go to a person; of the rest, a sample is drawn and
// the others pass without review.
export const selectForReview = (
  records: PipelineRecord[],
  sample: ReviewSample,
  seed: number,
): Selection => {
  const ready = records.filter(record => record.decomposed && !record.review);
  const flagged = ready.filter(
    record => record.doubts.length > 0 || (record.decomposed?.uncertain.length ?? 0) > 0,
  );
  const clean = ready.filter(record => !flagged.includes(record));
  const random = seeded(seed);
  const shuffled = clean
    .map(record => ({ record, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ record }) => record);
  const sampled = shuffled.slice(0, sampleCount(clean.length, sample));
  return {
    pending: [...flagged, ...sampled].map(record => record.id),
    skipped: shuffled.slice(sampled.length).map(record => record.id),
  };
};

const minutes = (seconds: number | undefined) =>
  seconds === undefined ? '' : ` · ${Math.round(seconds / 60)} min`;

const stepLines = (recipe: Recipe): string[] => {
  const tracks = new Map(recipe.tracks.map(track => [track.id, track.label]));
  return recipe.steps.map(step => {
    const after = step.dependsOn.length > 0 ? ` (after ${step.dependsOn.join(', ')})` : '';
    const timer = step.timerLabel ? ` · timer «${step.timerLabel}»` : '';
    const photo = step.photo ? ' · photo' : '';
    return `- **${step.id}** [${tracks.get(step.trackId) ?? step.trackId}] ${step.attention}${minutes(step.durationSec)}${timer}${photo}${after}: ${step.text}`;
  });
};

// One section of the review sheet: the source lines next to what the pipeline made of them.
export const reviewSection = (record: PipelineRecord): string => {
  const recipe = record.decomposed?.recipe ?? record.normalized;
  if (!recipe) return '';
  const lines = [
    `## ${recipe.title}`,
    '',
    `id \`${record.id}\` · [${record.raw.pageTitle}](${record.raw.pageUrl}) · ${recipe.servings} servings`,
    '',
    '### Ingredients',
    ...recipe.ingredients.map((item, index) => {
      const source = record.raw.ingredients[index]?.line ?? '';
      const amount = item.amount === null ? '' : `${item.amount} `;
      const product = item.productId ? ` → ${item.productId}` : ' → (not in catalogue)';
      return `- **${item.id}** ${amount}${item.unit} ${item.name}${product}  \n  source: ${source}`;
    }),
    '',
    '### Steps',
    ...stepLines(recipe),
  ];
  const uncertain = record.decomposed?.uncertain ?? [];
  if (uncertain.length > 0 || record.doubts.length > 0) {
    lines.push('', '### Check');
    uncertain.forEach(mark => lines.push(`- AI unsure: ${JSON.stringify(mark)}`));
    record.doubts.forEach(doubt =>
      lines.push(
        `- ${doubt.stage}: ${doubt.kind}${doubt.targetId ? ` (${doubt.targetId})` : ''}${doubt.detail ? ` — ${doubt.detail}` : ''}`,
      ),
    );
  }
  return lines.join('\n');
};

export const reviewSheet = (records: PipelineRecord[]): string =>
  [
    '# Recipe base review',
    '',
    'Approve: `node scripts/recipe-base/run.mjs review approve <id>`; reject with',
    '`review reject <id> --note "…"`.',
    '',
    ...records
      .map(reviewSection)
      .filter(Boolean)
      .flatMap(section => [section, '']),
  ].join('\n');

// The owner's spot check after the pipeline's own review (plan 2.7, «a random sample cooked or
// checked by eye»): a seeded share of the approved recipes, on the same sheet as the review.
export const ownerSample = (
  records: PipelineRecord[],
  sample: ReviewSample,
  seed: number,
): PipelineRecord[] => {
  const approved = records.filter(record => record.review?.status === 'approved');
  const random = seeded(seed);
  return approved
    .map(record => ({ record, key: random() }))
    .sort((a, b) => a.key - b.key)
    .slice(0, sampleCount(approved.length, sample))
    .map(({ record }) => record);
};

export const ownerSheet = (records: PipelineRecord[]): string =>
  [
    '# Recipe base: owner spot check',
    '',
    'A random sample of recipes the pipeline approved. Read each layout against its source page',
    '(or cook it); report a wrong timer, dependency or lost instruction with its id.',
    '',
    ...records
      .map(reviewSection)
      .filter(Boolean)
      .flatMap(section => [section, '']),
  ].join('\n');

// Only reviewed-and-approved or sampled-out recipes go on to translation.
export const passedReview = (record: PipelineRecord): boolean =>
  record.review?.status === 'approved' || record.review?.status === 'skipped';
