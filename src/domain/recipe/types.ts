import type { Unit } from '~/domain/units/types';

// The recipe model (docs/02-architecture.md, «Рецепт як набір доріжок»): a graph of steps laid
// out on tracks, not a numbered list.

export type TrackKind =
  'pot' | 'pan' | 'oven' | 'board' | 'bowl' | 'kettle' | 'grill' | 'multicooker' | 'other';

// The process a step runs: it picks the animation and the alarm sound (docs/04-design.md,
// «Каталог анімацій процесів», the nine v1 processes plus a neutral fallback).
export type ProcessType =
  'boil' | 'simmer' | 'fry' | 'bake' | 'chop' | 'mix' | 'rest' | 'chill' | 'kettle' | 'other';

export type Attention = 'active' | 'passive';

export type Heat = 'low' | 'medium' | 'high' | { tempC: number };

export type RecipeLocale = 'uk' | 'en' | 'de' | 'pt';

export interface Ingredient {
  id: string;
  // Link to the products catalogue, for merging in the shopping list.
  productId?: string;
  name: string;
  // `null` for «за смаком».
  amount: number | null;
  unit: Unit;
  // «для соусу», «для тіста».
  group?: string;
  optional: boolean;
}

export interface Track {
  id: string;
  kind: TrackKind;
  // «Каструля», «Велика сковорідка».
  label: string;
}

// Who made a photo and on what terms (data-offline.mdc: every photo carries its own author and
// licence, and the recipe page shows them).
export interface PhotoCredit {
  author?: string;
  license?: string;
  sourceUrl?: string;
}

export interface StepPhoto extends PhotoCredit {
  // A path in the `recipe-media` storage bucket, or a file on the device.
  file: string;
}

export interface StepReminder {
  everySec: number;
  text: string;
}

export interface Step {
  id: string;
  trackId: string;
  // Short, for cards: «Варимо макарони».
  title: string;
  text: string;
  photo?: StepPhoto;
  // The label in the timers block («макарони»); required when the step has a duration.
  timerLabel?: string;
  // What the ringing timer says («Пора злити»); the app's default when absent.
  ringLabel?: string;
  // The verb on the step's action button («Виклав», «Розігрів»); the app's default when absent.
  actionLabel?: string;
  process: ProcessType;
  // A step with a duration has a timer.
  durationSec?: number;
  attention: Attention;
  heat?: Heat;
  // Steps that must be finished before this one.
  dependsOn: string[];
  reminders?: StepReminder[];
  ingredientIds: string[];
}

export interface RecipeSource {
  type: 'manual' | 'ai' | 'import' | 'api' | 'fork';
  url?: string;
  parentRecipeId?: string;
  provider?: string;
  license?: string;
  attribution?: string;
  modified?: boolean;
}

export interface Recipe {
  id: string;
  authorId: string;
  title: string;
  description: string;
  // A path in the `recipe-media` storage bucket, or a file on the device.
  coverPhoto?: string;
  // The cover's author and licence, for a cover that is not the author's own (the base).
  coverCredit?: PhotoCredit;
  // A few dozen characters a card paints at once while the cover loads (scripts/media).
  coverBlurhash?: string;
  // The base number of servings the amounts are written for.
  servings: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  cuisine?: string;
  tags: string[];
  visibility: 'public' | 'private';
  locale: RecipeLocale;
  source: RecipeSource;
  ingredients: Ingredient[];
  tracks: Track[];
  steps: Step[];
}
