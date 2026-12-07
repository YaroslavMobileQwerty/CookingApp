import { historyEntryId, useHistoryStore } from '~/shared/store/history';

const input = {
  sessionId: 's1',
  cookedAt: 1000,
  elapsedSec: 600,
  dishes: [
    { recipeId: 'a', title: 'A', servings: 2 },
    { recipeId: 'b', title: 'B', servings: 4 },
  ],
};

describe('useHistoryStore', () => {
  beforeEach(() => useHistoryStore.setState({ entries: [] }));

  it('H3 · records one entry per dish, once per session', () => {
    expect(useHistoryStore.getState().record(input)).toHaveLength(2);
    expect(useHistoryStore.getState().record(input)).toEqual([]);

    expect(useHistoryStore.getState().entries.map(entry => entry.id)).toEqual([
      historyEntryId('s1', 'a'),
      historyEntryId('s1', 'b'),
    ]);
  });

  it('F7 · keeps the rating within 1–5 and attaches a photo', () => {
    useHistoryStore.getState().record(input);
    const id = historyEntryId('s1', 'a');

    useHistoryStore.getState().rate(id, 9);
    useHistoryStore.getState().attachPhoto(id, { uri: 'x', caption: '', isPublic: false });

    expect(useHistoryStore.getState().entries[0]).toMatchObject({
      rating: 5,
      photo: { uri: 'x', isPublic: false },
    });
  });

  it('H3 · removes an entry and restores it in its place, once', () => {
    useHistoryStore.getState().record(input);
    const ids = useHistoryStore.getState().entries.map(entry => entry.id);
    const second = ids[1] ?? '';

    const removed = useHistoryStore.getState().remove(second);
    expect(removed?.index).toBe(1);
    expect(useHistoryStore.getState().entries.map(entry => entry.id)).not.toContain(second);
    expect(useHistoryStore.getState().remove('missing')).toBeNull();

    if (removed) {
      useHistoryStore.getState().restore(removed.entry, removed.index);
      useHistoryStore.getState().restore(removed.entry, removed.index);
    }
    expect(useHistoryStore.getState().entries.map(entry => entry.id)).toEqual(ids);
  });

  it('Т94 · puts entries from another device by id', () => {
    useHistoryStore.getState().record(input);
    const [first] = useHistoryStore.getState().entries;
    if (!first) throw new Error('no entry');

    useHistoryStore.getState().put([{ ...first, rating: 3 }]);

    expect(useHistoryStore.getState().entries).toHaveLength(2);
    expect(useHistoryStore.getState().entries[0]).toMatchObject({ id: first.id, rating: 3 });
  });
});
