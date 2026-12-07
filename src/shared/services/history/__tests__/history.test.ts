import { historyRowValues } from '~/domain/book/historyRows';
import { SyncFailure } from '~/shared/api/syncBackend';
import {
  attachCookedPhoto,
  rateCooking,
  receiveHistory,
  recordCooking,
  removeCooking,
  restoreCooking,
} from '~/shared/services/history';
import { pullChanges, type RemoteRow } from '~/shared/services/sync';
import { historyEntryId, useHistoryStore } from '~/shared/store/history';
import { useSyncQueueStore } from '~/shared/store/syncQueue';

jest.mock('~/shared/services/sync', () => ({
  ...jest.requireActual('~/shared/services/sync'),
  pullChanges: jest.fn(),
}));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const INPUT = {
  sessionId: 's1',
  cookedAt: Date.parse('2026-12-07T18:00:00.000Z'),
  elapsedSec: 600,
  dishes: [
    { recipeId: 'a', title: 'A', servings: 2 },
    { recipeId: 'b', title: 'B', servings: 4 },
  ],
};
const A = historyEntryId('s1', 'a');
const B = historyEntryId('s1', 'b');

const queue = () => useSyncQueueStore.getState().entries;
const entries = () => useHistoryStore.getState().entries;
const queued = (id: string) => queue().find(entry => entry.key.id === id);

const serve = (rows: RemoteRow[]) =>
  jest.mocked(pullChanges).mockImplementation(async (table, onRows) => {
    expect(table).toBe('cooking_history');
    if (rows.length > 0) await onRows(rows);
    return rows.length;
  });

const row = (id: string, values: Record<string, unknown>, clock = {}): RemoteRow => ({
  key: { id },
  values,
  clock,
  updatedAt: '2026-12-07T19:00:00Z',
});

beforeEach(() => {
  jest.mocked(pullChanges).mockReset();
  useHistoryStore.setState({ entries: [] });
  useSyncQueueStore.setState({ entries: [] });
});

describe('Т94 · history changes go to the queue', () => {
  it('records on the device at once and queues a whole row per new dish, once', () => {
    recordCooking(INPUT, 100);
    recordCooking(INPUT, 200);

    expect(entries().map(entry => entry.id)).toEqual([A, B]);
    expect(queue()).toHaveLength(2);
    const [first] = entries();
    if (!first) throw new Error('no entry');
    expect(queued(A)).toMatchObject({
      table: 'cooking_history',
      values: historyRowValues(first),
      clock: { title: 100, cooked_at: 100, deleted_at: 100 },
    });
  });

  it('queues only the field F7 changed', () => {
    recordCooking(INPUT, 100);
    useSyncQueueStore.setState({ entries: [] });

    rateCooking(A, 4, 200);
    attachCookedPhoto(A, { uri: 'file:///dish.jpg', caption: '', isPublic: false }, 300);

    expect(queue()).toHaveLength(1);
    expect(queued(A)?.values).toEqual({
      rating: 4,
      photo: { file: 'file:///dish.jpg', caption: '', isPublic: false },
    });
    expect(queued(A)?.clock).toEqual({ rating: 200, photo: 300 });
  });

  it('a swipe queues the deletion and «Скасувати» queues the entry back', () => {
    recordCooking(INPUT, 100);
    useSyncQueueStore.setState({ entries: [] });

    const removed = removeCooking(B, 200);
    expect(queued(B)?.values).toEqual({ deleted_at: new Date(200).toISOString() });
    expect(removeCooking('missing', 210)).toBeNull();

    if (removed) restoreCooking(removed.entry, removed.index, 300);
    expect(entries().map(entry => entry.id)).toEqual([A, B]);
    expect(queued(B)?.values).toMatchObject({ deleted_at: null, title: 'B' });
    expect(queue()).toHaveLength(1);
  });
});

describe('Т94 · receiveHistory', () => {
  it('merges rows by id, newest first, and removes deleted ones', async () => {
    recordCooking(INPUT, 100);
    const [first] = entries();
    if (!first) throw new Error('no entry');
    useSyncQueueStore.setState({ entries: [] });
    serve([
      row(A, { ...historyRowValues(first), rating: 5 }),
      row(B, { deleted_at: '2026-12-07T19:00:00Z' }),
      row('s0:c', {
        ...historyRowValues({ ...first, id: 's0:c', sessionId: 's0', recipeId: 'c' }),
        cooked_at: '2026-12-06T18:00:00.000Z',
        photo: { file: 'u1/history/p1.jpg', caption: 'Вийшло', isPublic: true },
      }),
    ]);

    await expect(receiveHistory()).resolves.toBe(3);

    expect(entries().map(entry => entry.id)).toEqual([A, 's0:c']);
    expect(entries()[0]).toMatchObject({ rating: 5 });
    expect(entries()[1]?.photo).toEqual({
      uri: 'u1/history/p1.jpg',
      caption: 'Вийшло',
      isPublic: true,
    });
  });

  it('keeps a field still waiting in the queue with a newer clock', async () => {
    recordCooking(INPUT, 100);
    rateCooking(A, 2, 500);
    const [first] = entries();
    if (!first) throw new Error('no entry');
    serve([row(A, { ...historyRowValues(first), rating: 5 }, { rating: 300 })]);

    await receiveHistory();

    expect(entries()[0]).toMatchObject({ id: A, rating: 2 });
  });

  it('stops quietly when the network goes away', async () => {
    jest.mocked(pullChanges).mockRejectedValue(new SyncFailure('network', 'offline'));

    await expect(receiveHistory()).resolves.toBe(0);
  });
});
