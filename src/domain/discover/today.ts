// B1 · «Що приготувати сьогодні» (docs/06-interactions/B-today.md; owner decision 07.12.2026,
// Т81): three recipe cards picked by the user's tastes (A3), the time of day and what they have
// not cooked yet. The A3 restrictions («без м'яса», allergies, «не їм») keep a recipe out before
// it gets here (the server's `today_suggestion_pool`, or the device search offline); this rule
// orders what is left. Which tags stand for each meal is provisional.

export const TODAY_COUNT = 3;

export const MEALS = ['breakfast', 'lunch', 'dinner'] as const;
export type Meal = (typeof MEALS)[number];

// Dish-type tags (Т31) that fit each meal. The base has no `lunch` tag yet, so lunch also takes
// soups and salads.
export const MEAL_TAGS: Record<Meal, readonly string[]> = {
  breakfast: ['breakfast'],
  lunch: ['lunch', 'soup', 'salad'],
  dinner: ['dinner'],
};

// Breakfast from 5:00 to 11:00, lunch from 11:00 to 16:00, dinner the rest of the day and night.
export const mealAt = (at: number): Meal => {
  const hour = new Date(at).getHours();
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  return 'dinner';
};

// The local calendar day, «2026-12-07»: the seed that keeps the cards in place for the day.
export const dayKey = (at: number): string => {
  const date = new Date(at);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export interface TodayCandidate {
  id: string;
  cuisine?: string | null;
  tags: readonly string[];
}

export interface TodayContext {
  meal: Meal;
  // A3 «Кухні».
  cuisines: readonly string[];
  // Recipes from the cooking history.
  cooked: ReadonlySet<string>;
  // `dayKey` of the moment the screen opened.
  day: string;
}

// FNV-1a, 32 bits: the same order for the same day and recipe on every device and render.
const hash = (text: string): number => {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
};

// Recipes not cooked yet come first; among them the ones for this meal, then the A3 cuisines; the
// day's seed orders the rest. A cooked recipe or one for another meal fills a gap only when
// nothing better is left. Returns up to `count` candidates, each once.
export const pickToday = <T extends TodayCandidate>(
  candidates: readonly T[],
  { meal, cuisines, cooked, day }: TodayContext,
  count: number = TODAY_COUNT,
): T[] => {
  const mealTags = MEAL_TAGS[meal];
  const seen = new Set<string>();
  const ranked = candidates.flatMap(candidate => {
    if (seen.has(candidate.id)) return [];
    seen.add(candidate.id);
    return [
      {
        candidate,
        key: [
          cooked.has(candidate.id) ? 1 : 0,
          candidate.tags.some(tag => mealTags.includes(tag)) ? 0 : 1,
          candidate.cuisine && cuisines.includes(candidate.cuisine) ? 0 : 1,
          hash(`${day}:${candidate.id}`),
        ],
      },
    ];
  });
  ranked.sort((a, b) => {
    for (let index = 0; index < a.key.length; index += 1) {
      const diff = (a.key[index] ?? 0) - (b.key[index] ?? 0);
      if (diff !== 0) return diff;
    }
    return a.candidate.id < b.candidate.id ? -1 : a.candidate.id > b.candidate.id ? 1 : 0;
  });
  return ranked.slice(0, count).map(item => item.candidate);
};
