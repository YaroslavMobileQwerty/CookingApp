import type { CookedPhoto, HistoryEntry } from '~/domain/book/history';
import { historyFromRow, type HistoryRowField, historyRowValues } from '~/domain/book/historyRows';
import { SyncFailure } from '~/shared/api/syncBackend';
import { reportError } from '~/shared/services/crashReporting';
import { mergeRemote, pullChanges } from '~/shared/services/sync';
import { type RecordInput, useHistoryStore } from '~/shared/store/history';
import { queueEntryId, useSyncQueueStore } from '~/shared/store/syncQueue';

// H3 · Історія готувань on the device and on the server, like the book (Т94, 07.12.2026;
// docs/02-architecture.md, «Синхронізація «спершу на пристрої»»). Every change lands in the store
// at once and goes to the sync queue as a `cooking_history` row; nothing here awaits the network,
// so finishing a cooking never waits for it.

const store = () => useHistoryStore.getState();
const iso = (time: number) => new Date(time).toISOString();

const queueEntry = (entry: HistoryEntry, now: number, fields?: HistoryRowField[]) => {
  const values = historyRowValues(entry);
  useSyncQueueStore
    .getState()
    .enqueue(
      'cooking_history',
      { id: entry.id },
      fields ? Object.fromEntries(fields.map(field => [field, values[field]])) : values,
      now,
    );
};

const findEntry = (entryId: string) => store().entries.find(entry => entry.id === entryId);

// F2 «Завершити готування», F6, D1 «Завершити й почати це»: one entry per dish.
export const recordCooking = (input: RecordInput, now: number): HistoryEntry[] => {
  const added = store().record(input);
  added.forEach(entry => queueEntry(entry, now));
  return added;
};

// F7 · stars.
export const rateCooking = (entryId: string, rating: number, now: number): void => {
  store().rate(entryId, rating);
  const entry = findEntry(entryId);
  if (entry) queueEntry(entry, now, ['rating']);
};

// F7 · «Сфотографувати страву»: the photo stays in the history whether it is public or not.
export const attachCookedPhoto = (entryId: string, photo: CookedPhoto, now: number): void => {
  store().attachPhoto(entryId, photo);
  const entry = findEntry(entryId);
  if (entry) queueEntry(entry, now, ['photo']);
};

// H3 · swipe left. Returns the entry and its place, for «Скасувати».
export const removeCooking = (
  entryId: string,
  now: number,
): { entry: HistoryEntry; index: number } | null => {
  const removed = store().remove(entryId);
  if (removed) {
    useSyncQueueStore
      .getState()
      .enqueue('cooking_history', { id: entryId }, { deleted_at: iso(now) }, now);
  }
  return removed;
};

// H3 · «Скасувати» after a swipe.
export const restoreCooking = (entry: HistoryEntry, index: number, now: number): void => {
  store().restore(entry, index);
  queueEntry(entry, now);
};

// Entries other devices wrote, merged by id (a field still waiting in this device's queue keeps
// its local value). A photo keeps the stored path the server sends, as the book's photos do.
// Runs with the book: after the queue was sent, on start, when the network returns, in the
// foreground and when the account changes (`hooks/useSync`). The network going away stops it
// quietly; the next run picks up from the cursor.
export const receiveHistory = async (): Promise<number> => {
  try {
    return await pullChanges('cooking_history', rows => {
      const entries = useSyncQueueStore.getState().entries;
      const put: HistoryEntry[] = [];
      rows.forEach(row => {
        const id = row.key.id;
        if (!id) return;
        const pending = entries.find(
          entry => entry.id === queueEntryId('cooking_history', row.key),
        );
        const outcome = historyFromRow(id, mergeRemote(row, pending));
        if (outcome?.kind === 'deleted') store().remove(id);
        else if (outcome) put.push(outcome.entry);
        else reportError(new Error(`Unreadable cooking_history row ${id}`), 'sync.receive history');
      });
      store().put(put);
    });
  } catch (error) {
    if (error instanceof SyncFailure && error.kind === 'network') return 0;
    throw error;
  }
};
