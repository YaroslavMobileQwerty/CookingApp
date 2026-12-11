// H3 · Історія готувань (docs/06-interactions/H-book.md): the entries, which notes belong to an
// entry, and how entries from another device join the list.

// F7 · stars.
export const MAX_RATING = 5;

export interface CookedPhoto {
  // A file on this device, or a stored path in `recipe-media` once it came from the server.
  uri: string;
  caption: string;
  isPublic: boolean;
}

export interface HistoryEntry {
  // `${sessionId}:${recipeId}`: recording the same session twice changes nothing.
  id: string;
  sessionId: string;
  recipeId: string;
  title: string;
  servings: number;
  cookedAt: number;
  elapsedSec: number;
  rating?: number;
  photo?: CookedPhoto;
}

// Entries another device wrote: one already in the list is replaced where it stands, a new one
// takes its place by `cookedAt`, newest first, as H3 lists them.
export const putEntries = (
  entries: readonly HistoryEntry[],
  incoming: readonly HistoryEntry[],
): HistoryEntry[] => {
  const next = [...entries];
  incoming.forEach(entry => {
    const at = next.findIndex(item => item.id === entry.id);
    if (at >= 0) {
      next[at] = entry;
      return;
    }
    const before = next.findIndex(item => item.cookedAt < entry.cookedAt);
    next.splice(before < 0 ? next.length : before, 0, entry);
  });
  return next;
};

// How many cookings were finished: a session with several dishes is one cooking.
export const finishedCookings = (entries: readonly Pick<HistoryEntry, 'sessionId'>[]): number =>
  new Set(entries.map(entry => entry.sessionId)).size;

export interface HistoryCooking {
  id: string;
  recipeId: string;
  cookedAt: number;
  elapsedSec: number;
}

export interface TimedNote {
  text: string;
  at: number;
}

// When the cooking of an entry began.
export const cookingStartedAt = (entry: HistoryCooking): number =>
  entry.cookedAt - entry.elapsedSec * 1000;

// The notes written to the recipe from the start of this cooking until the next cooking of the
// same recipe began (assumption in H-book.md). `entries` may come in any order.
export const entryNotes = <Note extends TimedNote>(
  entry: HistoryCooking,
  entries: readonly HistoryCooking[],
  notes: readonly Note[],
): Note[] => {
  const from = cookingStartedAt(entry);
  const next = entries
    .filter(other => other.recipeId === entry.recipeId && other.id !== entry.id)
    .map(cookingStartedAt)
    .filter(at => at > from)
    .reduce((earliest, at) => Math.min(earliest, at), Number.POSITIVE_INFINITY);
  return notes.filter(note => note.at >= from && note.at < next);
};

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS_IN_WEEK = 7;

// Midnight of the day `at` falls on, on this device.
const startOfDay = (at: number): number => {
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
};

// Whole calendar days from the day of `at` to the day of `now`; rounding absorbs a daylight
// saving shift.
const daysBetween = (at: number, now: number): number =>
  Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);

// The week starts on Monday, as in the first release's languages.
const startOfWeek = (at: number): number => {
  const day = new Date(startOfDay(at));
  const sinceMonday = (day.getDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK;
  day.setDate(day.getDate() - sinceMonday);
  return day.getTime();
};

// H1 «Нещодавно готували», H3: how the day of a cooking is named. `week` is one of the six days
// before yesterday, named by its weekday; `date` is older, named by its date.
export type CookedDay = 'today' | 'yesterday' | 'week' | 'date';

export const cookedDay = (at: number, now: number): CookedDay => {
  const days = daysBetween(at, now);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < DAYS_IN_WEEK) return 'week';
  return 'date';
};

// H3 groups the entries: «Цього тижня», «Минулого тижня», then one group per month.
export type HistoryGroup =
  { kind: 'thisWeek' } | { kind: 'lastWeek' } | { kind: 'month'; year: number; month: number };

export const historyGroup = (at: number, now: number): HistoryGroup => {
  const thisWeek = startOfWeek(now);
  if (at >= thisWeek) return { kind: 'thisWeek' };
  if (daysBetween(at, thisWeek) <= DAYS_IN_WEEK) return { kind: 'lastWeek' };
  const day = new Date(at);
  return { kind: 'month', year: day.getFullYear(), month: day.getMonth() };
};

const groupKey = (group: HistoryGroup): string =>
  group.kind === 'month' ? `${group.year}-${group.month}` : group.kind;

// The entries, newest first as the store keeps them, cut into H3's groups in that order.
export const groupHistory = <Entry extends { cookedAt: number }>(
  entries: readonly Entry[],
  now: number,
): { key: string; group: HistoryGroup; entries: Entry[] }[] =>
  entries.reduce<{ key: string; group: HistoryGroup; entries: Entry[] }[]>((groups, entry) => {
    const group = historyGroup(entry.cookedAt, now);
    const key = groupKey(group);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.entries.push(entry);
    else groups.push({ key, group, entries: [entry] });
    return groups;
  }, []);

// H1 «Нещодавно готували»: the latest cooking of each recipe, newest first, at most `limit`.
export const recentCookings = <Entry extends { recipeId: string }>(
  entries: readonly Entry[],
  limit: number,
): Entry[] => {
  const seen = new Set<string>();
  return entries
    .filter(entry => {
      if (seen.has(entry.recipeId)) return false;
      seen.add(entry.recipeId);
      return true;
    })
    .slice(0, limit);
};

// D1 · «Шапка»: the photos I took of this dish on F7, newest first.
export interface RecipeCookedPhoto {
  entryId: string;
  uri: string;
  caption: string;
  cookedAt: number;
}

export const recipeCookedPhotos = (
  entries: readonly HistoryEntry[],
  recipeId: string,
): RecipeCookedPhoto[] =>
  entries
    .filter(entry => entry.recipeId === recipeId && entry.photo)
    .map(entry => ({
      entryId: entry.id,
      uri: entry.photo?.uri ?? '',
      caption: entry.photo?.caption ?? '',
      cookedAt: entry.cookedAt,
    }))
    .sort((a, b) => b.cookedAt - a.cookedAt);

// Cards of my recipes (B1, H1, H2, G2): my newest photo of each dish from F7, by recipe id.
// Built once per list, so a card does not scan the whole history.
export const latestCookedPhotos = (
  entries: readonly HistoryEntry[],
): ReadonlyMap<string, string> => {
  const latest = new Map<string, { uri: string; cookedAt: number }>();
  for (const entry of entries) {
    if (!entry.photo) continue;
    const known = latest.get(entry.recipeId);
    if (!known || entry.cookedAt > known.cookedAt) {
      latest.set(entry.recipeId, { uri: entry.photo.uri, cookedAt: entry.cookedAt });
    }
  }
  return new Map([...latest].map(([recipeId, photo]) => [recipeId, photo.uri]));
};

// The photo a card of a recipe shows: its cover; without one, my newest photo of it from F7, as
// D1 · «Шапка» does. The recipe itself does not change.
export const cardPhoto = (
  recipe: { id: string; coverPhoto?: string },
  cookedPhotos: ReadonlyMap<string, string>,
): string | undefined => recipe.coverPhoto ?? cookedPhotos.get(recipe.id);
