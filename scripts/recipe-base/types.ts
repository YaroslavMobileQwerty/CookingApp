import type { RecipeLocale } from '~/domain/recipe/types';

// Shapes that move between the stages of the recipe-base pipeline (docs/10-implementation-plan.md,
// 2.7; docs/02-architecture.md, «База рецептів»). Every recipe passes each stage once; what a stage
// produced is kept on disk, so a stopped run picks up where it stopped.

export type SourceId = 'kochwiki' | 'wikibooks' | 'wikilivros';

// A recipe as the wiki page has it: plain lines, nothing parsed yet beyond the markup.
export interface RawRecipe {
  sourceId: SourceId;
  // The wiki page and, for pages with several variants, which one.
  pageTitle: string;
  variant?: string;
  pageUrl: string;
  locale: RecipeLocale;
  title: string;
  servingsText?: string;
  timeText?: string;
  // A file name on the wiki, without the `File:` prefix.
  image?: string;
  ingredients: RawIngredient[];
  steps: RawStep[];
  categories: string[];
  // The page revision the text was read from, for the attribution.
  revisionId?: number;
}

export interface RawIngredient {
  line: string;
  group?: string;
}

export interface RawStep {
  text: string;
  // A file name on the wiki, without the `File:` prefix.
  photo?: string;
}

// Author and licence of one wiki file, read from the file page.
export interface FileInfo {
  name: string;
  url: string;
  author?: string;
  license?: string;
  licenseUrl?: string;
  descriptionUrl?: string;
}

export type StageName = 'normalize' | 'decompose' | 'review' | 'translate' | 'media' | 'load';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'skipped';
