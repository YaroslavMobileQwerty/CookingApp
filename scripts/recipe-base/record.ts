import { createHash } from 'node:crypto';

import type { UncertainMark } from '~/domain/ai/parallelize';
import type { RecipeTranslation } from '~/domain/recipe/translation';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';

import type { RawRecipe, ReviewStatus, StageName } from './types';

// What the pipeline knows about one recipe, one JSON file per recipe under the work folder. A
// stage that has a result is never run again for that recipe unless the result is cleared.

// Something a reviewer should look at that the stage could not settle itself.
export interface Doubt {
  stage: StageName;
  kind: string;
  // The ingredient or step it is about, by id.
  targetId?: string;
  detail?: string;
}

export interface StoredFile {
  // Path inside the `recipe-media` bucket.
  file: string;
  author?: string;
  license?: string;
  sourceUrl?: string;
  // Painted by a card while the small copy loads (scripts/media/encode.ts).
  blurhash?: string;
}

export interface TranslationResult {
  translation: RecipeTranslation;
  provider: string;
  // Problems the checks found; a translation with problems is not loaded.
  problems: string[];
}

export interface PipelineRecord {
  id: string;
  raw: RawRecipe;
  normalized?: Recipe;
  decomposed?: { recipe: Recipe; uncertain: UncertainMark[]; provider: string };
  review?: { status: ReviewStatus; note?: string; at: string };
  translations?: Partial<Record<RecipeLocale, TranslationResult>>;
  // Whether the page's cover can be used (`covers`), checked before any AI work.
  coverCheck?: { usable: boolean; license?: string; at: string };
  media?: { cover?: StoredFile; steps: Record<string, StoredFile>; dropped: string[] };
  loadedAt?: string;
  doubts: Doubt[];
  errors: { stage: StageName; message: string; at: string }[];
}

// A stable id for a page and variant, so a second run updates the same row: a name-based UUID
// (version 5 layout over SHA-1), because `recipes.id` is a uuid.
export const recipeIdFor = (raw: Pick<RawRecipe, 'sourceId' | 'pageTitle' | 'variant'>): string => {
  const bytes = createHash('sha1')
    .update(`recipe-base:${raw.sourceId}:${raw.pageTitle}:${raw.variant ?? ''}`)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x50;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

export const newRecord = (raw: RawRecipe): PipelineRecord => ({
  id: recipeIdFor(raw),
  raw,
  doubts: [],
  errors: [],
});

// The recipe as it stands after the latest stage that produced one.
export const currentRecipe = (record: PipelineRecord): Recipe | undefined =>
  record.decomposed?.recipe ?? record.normalized;
