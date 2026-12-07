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
