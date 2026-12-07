// Cooking session (docs/02-architecture.md, «Сесія готування»; .cursor/rules/cooking-engine.mdc).

import type { ProcessType } from '~/domain/recipe/types';

// What is stored. `ringing` is never stored: it is a running step whose `endsAt` has passed and
// that nobody acknowledged yet.
export type StoredStepStatus = 'todo' | 'running' | 'done' | 'skipped';
export type StepStatus = StoredStepStatus | 'ringing';

export interface StepState {
  // The dish the step belongs to.
  recipeId: string;
  status: StoredStepStatus;
  startedAt?: number;
  // When the timer ends: the only clock a timer has.
  endsAt?: number;
  acknowledgedAt?: number;
  completedAt?: number;
}

export interface SessionRecipe {
  recipeId: string;
  servings: number;
}

export type SessionStatus = 'active' | 'finished' | 'abandoned';

// F10 · Швидкий таймер: a timer without a recipe. Its state lives in `steps` under its own id
// (with an empty `recipeId`: it belongs to no dish) and it joins `timers` like a step's timer.
export interface QuickTimer {
  process: ProcessType;
  // The name typed in F10, or the process name when the field was left empty.
  label: string;
}

export interface CookingSession {
  id: string;
  // One to three dishes; the index is the dish's ink.
  recipes: SessionRecipe[];
  startedAt: number;
  targetFinishAt?: number;
  // Every step of every dish, in plan order, fixed at the start.
  order: string[];
  steps: Record<string, StepState>;
  // Timer steps shown in the timers block, in start order; never re-sorted on screen.
  timers: string[];
  // Quick timers by id (F10). Absent in sessions stored before quick timers existed.
  quick?: Record<string, QuickTimer>;
  status: SessionStatus;
  endedAt?: number;
}

// Every change to a session (F-cooking.md). Adding behaviour means adding an action.
export type SessionAction =
  | { type: 'startStep'; stepId: string; durationSec: number }
  | { type: 'startQuickTimer'; stepId: string; durationSec: number; timer: QuickTimer }
  | { type: 'completeStep'; stepId: string }
  | { type: 'acknowledgeTimer'; stepId: string }
  | { type: 'adjustTimer'; stepId: string; deltaSec: number }
  | { type: 'extendTimer'; stepId: string; addSec: number }
  | { type: 'finishEarly'; stepId: string }
  | { type: 'cancelTimer'; stepId: string }
  | { type: 'skipStep'; stepId: string }
  | { type: 'undoStep'; stepId: string }
  | { type: 'finish' }
  | { type: 'abandon' };
