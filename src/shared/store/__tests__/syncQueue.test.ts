import { queueEntryId, useSyncQueueStore } from '~/shared/store/syncQueue';

const NOTE = { id: 'note-1' };

beforeEach(() => {
  useSyncQueueStore.setState({ entries: [] });
});

describe('syncQueue', () => {
  it('queues a change with the time of every field', () => {
    useSyncQueueStore.getState().enqueue('notes', NOTE, { text: 'Більше солі' }, 100);

    expect(useSyncQueueStore.getState().entries).toEqual([
      {
        id: 'notes:id=note-1',
        table: 'notes',
        key: NOTE,
        attempts: 0,
        values: { text: 'Більше солі' },
        clock: { text: 100 },
      },
    ]);
  });

  it('merges changes of one row into one entry, newer field wins', () => {
    const { enqueue } = useSyncQueueStore.getState();
    enqueue('notes', NOTE, { text: 'Перша', target_kind: 'recipe' }, 100);
    enqueue('notes', NOTE, { text: 'Друга' }, 200);

    expect(useSyncQueueStore.getState().entries).toMatchObject([
      {
        values: { text: 'Друга', target_kind: 'recipe' },
        clock: { text: 200, target_kind: 100 },
      },
    ]);
  });

  it('keeps rows apart, and the key order does not matter', () => {
    const { enqueue } = useSyncQueueStore.getState();
    enqueue('collection_recipes', { collection_id: 'c', recipe_id: 'r' }, { deleted_at: null }, 1);
    enqueue('collection_recipes', { recipe_id: 'r', collection_id: 'c' }, { deleted_at: 'x' }, 2);
    enqueue('notes', NOTE, { text: 'Інша' }, 3);

    expect(useSyncQueueStore.getState().entries).toHaveLength(2);
    expect(queueEntryId('collection_recipes', { recipe_id: 'r', collection_id: 'c' })).toBe(
      'collection_recipes:collection_id=c&recipe_id=r',
    );
  });

  it('counts failed attempts and removes a sent entry', () => {
    const { enqueue, markAttempt, remove } = useSyncQueueStore.getState();
    enqueue('notes', NOTE, { text: 'x' }, 1);
    markAttempt('notes:id=note-1');

    expect(useSyncQueueStore.getState().entries[0]?.attempts).toBe(1);
    remove('notes:id=note-1');
    expect(useSyncQueueStore.getState().entries).toEqual([]);
  });
});
