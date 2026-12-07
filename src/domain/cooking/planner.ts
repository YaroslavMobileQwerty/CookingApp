import type { Recipe, Step, TrackKind } from '~/domain/recipe/types';

import { ACTIVE_STEP_ESTIMATE_SEC } from './constants';

// The planner (docs/02-architecture.md, «Рушій готування»; plan 1.2). From the step graphs of
// one to three recipes it builds one queue and a schedule:
// - steps start after everything they depend on;
// - steps of one track never overlap;
// - two hands-on (`active`) steps never overlap;
// - long passive processes start as early as possible (critical path first);
// - several dishes finish together: a shorter dish starts later.
// Shared cookware of two dishes is not taken into account (open question 30).

export interface PlannedStep {
  stepId: string;
  recipeId: string;
  // Seconds from the plan's origin.
  startSec: number;
  endSec: number;
}

export interface Plan {
  // Every step in queue order: the order of the step pager and of «Усі кроки».
  order: string[];
  steps: Record<string, PlannedStep>;
  // Seconds from the origin until everything is done.
  totalSec: number;
  // F1 · for comparison: cooking every step one after another.
  sequentialSec: number;
}

// The state of steps already under way, for a replan during cooking (offsets in seconds from
// the new origin, which is «now»).
export interface ProgressState {
  // Done or skipped steps.
  finished: ReadonlySet<string>;
  // Running timers: seconds until they end (0 when ringing).
  running: ReadonlyMap<string, number>;
}

interface Node {
  step: Step;
  recipeId: string;
  // Tracks are per recipe, so two dishes never share one by id.
  trackKey: string;
  durationSec: number;
  // Longest path from this step's start to its dish's end.
  tailSec: number;
  // Not before this offset: a shorter dish waits so all dishes finish together.
  releaseSec: number;
  order: number;
}

export const stepDurationSec = (step: Step): number =>
  step.durationSec ?? (step.attention === 'active' ? ACTIVE_STEP_ESTIMATE_SEC : 0);

const tails = (recipe: Recipe): Map<string, number> => {
  const memo = new Map<string, number>();
  const dependents = (stepId: string) => recipe.steps.filter(s => s.dependsOn.includes(stepId));
  const tail = (step: Step, seen: Set<string>): number => {
    const known = memo.get(step.id);
    if (known !== undefined) return known;
    if (seen.has(step.id)) return stepDurationSec(step);
    seen.add(step.id);
    const after = Math.max(0, ...dependents(step.id).map(next => tail(next, seen)));
    const value = stepDurationSec(step) + after;
    memo.set(step.id, value);
    return value;
  };
  recipe.steps.forEach(step => tail(step, new Set()));
  return memo;
};

interface SimulationResult {
  steps: Record<string, PlannedStep>;
  // The order steps were picked in: at the same start time, the one picked first comes first
  // (water on the stove before cutting the onion).
  picked: string[];
  totalSec: number;
}

const simulate = (nodes: Node[], progress?: ProgressState): SimulationResult => {
  const byId = new Map(nodes.map(node => [node.step.id, node]));
  const planned: Record<string, PlannedStep> = {};
  const endOf = new Map<string, number>();
  const trackFreeAt = new Map<string, number>();
  let handsFreeAt = 0;

  progress?.finished.forEach(stepId => endOf.set(stepId, 0));
  progress?.running.forEach((leftSec, stepId) => {
    const node = byId.get(stepId);
    endOf.set(stepId, leftSec);
    if (node) {
      trackFreeAt.set(node.trackKey, Math.max(trackFreeAt.get(node.trackKey) ?? 0, leftSec));
      planned[stepId] = { stepId, recipeId: node.recipeId, startSec: 0, endSec: leftSec };
    }
  });

  const pending = nodes.filter(node => !endOf.has(node.step.id));
  const picked: string[] = [...(progress?.running.keys() ?? [])];
  let time = 0;

  while (pending.length > 0) {
    const ready = pending
      .filter(node =>
        node.step.dependsOn.every(dep => {
          const end = endOf.get(dep);
          // A dependency outside the graph never blocks.
          return byId.has(dep) ? end !== undefined && end <= time : true;
        }),
      )
      .filter(node => node.releaseSec <= time)
      .filter(node => (trackFreeAt.get(node.trackKey) ?? 0) <= time)
      .filter(node => node.step.attention !== 'active' || handsFreeAt <= time)
      .sort((a, b) => b.tailSec - a.tailSec || a.order - b.order);

    const chosen = ready[0];
    if (chosen) {
      const end = time + chosen.durationSec;
      planned[chosen.step.id] = {
        stepId: chosen.step.id,
        recipeId: chosen.recipeId,
        startSec: time,
        endSec: end,
      };
      picked.push(chosen.step.id);
      endOf.set(chosen.step.id, end);
      trackFreeAt.set(chosen.trackKey, end);
      if (chosen.step.attention === 'active') handsFreeAt = end;
      pending.splice(pending.indexOf(chosen), 1);
      continue;
    }

    // Nothing can start now: move to the next moment something frees up.
    const candidates = [
      ...[...endOf.values()].filter(value => value > time),
      ...[...trackFreeAt.values()].filter(value => value > time),
      ...pending.map(node => node.releaseSec).filter(value => value > time),
      ...(handsFreeAt > time ? [handsFreeAt] : []),
    ];
    if (candidates.length === 0) {
      // Waiting on something that never ends (a broken graph): place the rest in order.
      pending.forEach(node => {
        planned[node.step.id] = {
          stepId: node.step.id,
          recipeId: node.recipeId,
          startSec: time,
          endSec: time + node.durationSec,
        };
        picked.push(node.step.id);
        time += node.durationSec;
      });
      break;
    }
    time = Math.min(...candidates);
  }

  const totalSec = Math.max(0, ...Object.values(planned).map(step => step.endSec));
  return { steps: planned, picked, totalSec };
};

const buildNodes = (recipes: readonly Recipe[], releases: readonly number[]): Node[] => {
  let order = 0;
  return recipes.flatMap((recipe, index) => {
    const tailOf = tails(recipe);
    return recipe.steps.map(step => ({
      step,
      recipeId: recipe.id,
      trackKey: `${recipe.id}/${step.trackId}`,
      durationSec: stepDurationSec(step),
      tailSec: tailOf.get(step.id) ?? stepDurationSec(step),
      releaseSec: releases[index] ?? 0,
      order: order++,
    }));
  });
};

export const plan = (recipes: readonly Recipe[]): Plan => {
  // Each dish alone, to know how long it takes; the longest one sets the finish line and the
  // others start that much later.
  const alone = recipes.map(recipe => simulate(buildNodes([recipe], [0])).totalSec);
  const longest = Math.max(0, ...alone);
  const releases = alone.map(length => longest - length);
  const { steps, picked, totalSec } = simulate(buildNodes(recipes, releases));
  const pickIndex = new Map(picked.map((stepId, index) => [stepId, index]));
  const order = Object.values(steps)
    .sort(
      (a, b) =>
        a.startSec - b.startSec || (pickIndex.get(a.stepId) ?? 0) - (pickIndex.get(b.stepId) ?? 0),
    )
    .map(step => step.stepId);
  const sequentialSec = recipes
    .flatMap(recipe => recipe.steps)
    .reduce((sum, step) => sum + stepDurationSec(step), 0);
  return { order, steps, totalSec, sequentialSec };
};

// F5 · «Буде готово о 19:25» during cooking: the rest of the work from now, with done steps
// gone and running timers holding their tracks. The queue order does not change.
export const replanRemainingSec = (recipes: readonly Recipe[], progress: ProgressState): number =>
  simulate(
    buildNodes(
      recipes,
      recipes.map(() => 0),
    ),
    progress,
  ).totalSec;

// F1 · «Попередження про спільний посуд»: kinds of cookware a home usually has one of, needed by
// two or more dishes. Unconfirmed which kinds count (F-cooking.md, assumptions).
const SINGLE_COOKWARE: readonly TrackKind[] = ['oven', 'grill', 'multicooker'];

export const sharedCookware = (recipes: readonly Recipe[]): TrackKind[] =>
  SINGLE_COOKWARE.filter(
    kind => recipes.filter(recipe => recipe.tracks.some(track => track.kind === kind)).length > 1,
  );

// H1 · «2 процеси паралельно»: the most timers the plan keeps running at the same moment.
export const parallelTimers = (recipes: readonly Recipe[], schedule: Plan): number => {
  const timed = new Set(
    recipes.flatMap(recipe => recipe.steps.filter(step => step.durationSec).map(step => step.id)),
  );
  const edges = Object.values(schedule.steps)
    .filter(item => timed.has(item.stepId) && item.endSec > item.startSec)
    .flatMap(item => [
      { at: item.startSec, delta: 1 },
      { at: item.endSec, delta: -1 },
    ])
    // An end and a start at the same second do not overlap.
    .sort((a, b) => a.at - b.at || a.delta - b.delta);
  let running = 0;
  let most = 0;
  edges.forEach(edge => {
    running += edge.delta;
    most = Math.max(most, running);
  });
  return most;
};
