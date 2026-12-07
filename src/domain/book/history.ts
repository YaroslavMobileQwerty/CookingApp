// H3 · Історія готувань (docs/06-interactions/H-book.md): which notes belong to an entry.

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
