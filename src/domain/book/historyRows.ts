import { type CookedPhoto, type HistoryEntry, MAX_RATING } from './history';

// H3 · a history entry as a `cooking_history` row and back (docs/02-architecture.md,
// «Синхронізація «спершу на пристрої»»). The values coming in are already merged with this
// device's pending changes. A row the app cannot read is dropped (null), never kept half-built.

type Values = Readonly<Record<string, unknown>>;

const iso = (time: number) => new Date(time).toISOString();

const timeOf = (value: unknown): number | null => {
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : null;
};

const wholeAtLeast = (value: unknown, min: number): number | null => {
  const number = typeof value === 'string' ? Number(value) : value;
  return typeof number === 'number' && Number.isInteger(number) && number >= min ? number : null;
};

// `{ file, caption, isPublic }`: `file` is the name the sync engine looks for when it turns a
// device file into a stored path before sending (`services/sync/photos.ts`).
const photoValue = (photo: CookedPhoto | undefined) =>
  photo ? { file: photo.uri, caption: photo.caption, isPublic: photo.isPublic } : null;

const photoFromValue = (
  value: unknown,
  photoFile: (file: string) => string,
): CookedPhoto | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const { file, caption, isPublic } = value as Record<string, unknown>;
  if (typeof file !== 'string' || file === '') return undefined;
  return {
    uri: photoFile(file),
    caption: typeof caption === 'string' ? caption : '',
    isPublic: isPublic === true,
  };
};

export const historyRowValues = (entry: HistoryEntry) => ({
  session_id: entry.sessionId,
  recipe_id: entry.recipeId,
  title: entry.title,
  servings: entry.servings,
  cooked_at: iso(entry.cookedAt),
  elapsed_sec: entry.elapsedSec,
  rating: entry.rating ?? null,
  photo: photoValue(entry.photo),
  deleted_at: null,
});

export type HistoryRowField = keyof ReturnType<typeof historyRowValues>;

export type HistoryRowOutcome = { kind: 'deleted' } | { kind: 'entry'; entry: HistoryEntry } | null;

// `photoFile` turns a stored photo path into what the device shows (the path itself by default).
export const historyFromRow = (
  id: string,
  values: Values,
  photoFile: (file: string) => string = file => file,
): HistoryRowOutcome => {
  if (values.deleted_at) return { kind: 'deleted' };
  const { session_id: sessionId, recipe_id: recipeId, title } = values;
  const cookedAt = timeOf(values.cooked_at);
  const servings = wholeAtLeast(values.servings, 1);
  const elapsedSec = wholeAtLeast(values.elapsed_sec, 0);
  if (
    typeof sessionId !== 'string' ||
    typeof recipeId !== 'string' ||
    typeof title !== 'string' ||
    cookedAt === null ||
    servings === null ||
    elapsedSec === null
  ) {
    return null;
  }
  const rating = wholeAtLeast(values.rating, 1);
  const photo = photoFromValue(values.photo, photoFile);
  return {
    kind: 'entry',
    entry: {
      id,
      sessionId,
      recipeId,
      title,
      servings,
      cookedAt,
      elapsedSec,
      ...(rating !== null && rating <= MAX_RATING ? { rating } : {}),
      ...(photo ? { photo } : {}),
    },
  };
};
