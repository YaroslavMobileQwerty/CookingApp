import {
  cardPhoto,
  cookedDay,
  cookingStartedAt,
  entryNotes,
  finishedCookings,
  groupHistory,
  type HistoryEntry,
  historyGroup,
  latestCookedPhotos,
  putEntries,
  recentCookings,
} from '~/domain/book/history';

const MIN = 60_000;

const entry = (id: string, recipeId: string, startedAt: number, elapsedMin = 30) => ({
  id,
  recipeId,
  cookedAt: startedAt + elapsedMin * MIN,
  elapsedSec: elapsedMin * 60,
});

describe('H3 · entry notes', () => {
  const first = entry('a', 'pasta', 0);
  const second = entry('b', 'pasta', 100 * MIN);
  const other = entry('c', 'salad', 50 * MIN);
  const entries = [second, other, first];
  const notes = [
    { text: 'before', at: -MIN },
    { text: 'during', at: 10 * MIN },
    { text: 'after, on F7', at: 40 * MIN },
    { text: 'next cooking', at: 110 * MIN },
  ];

  it('starts at the beginning of the cooking', () => {
    expect(cookingStartedAt(first)).toBe(0);
  });

  it('takes the notes from this cooking until the next one of the same recipe', () => {
    expect(entryNotes(first, entries, notes).map(note => note.text)).toEqual([
      'during',
      'after, on F7',
    ]);
    expect(entryNotes(second, entries, notes).map(note => note.text)).toEqual(['next cooking']);
  });

  it('another recipe does not end the window', () => {
    expect(entryNotes(first, [first, other], notes)).toHaveLength(3);
  });
});

describe('Т94 · entries from another device', () => {
  const at = (id: string, cookedAt: number, title = id): HistoryEntry => ({
    id,
    sessionId: id,
    recipeId: 'r',
    title,
    servings: 2,
    cookedAt,
    elapsedSec: 60,
  });

  it('replaces a known entry where it stands and slots a new one in by time, newest first', () => {
    const list = [at('c', 300), at('a', 100)];

    const next = putEntries(list, [
      at('a', 100, 'renamed'),
      at('b', 200),
      at('z', 50),
      at('n', 400),
    ]);

    expect(next.map(entry => entry.id)).toEqual(['n', 'c', 'b', 'a', 'z']);
    expect(next.find(entry => entry.id === 'a')?.title).toBe('renamed');
    expect(list.map(entry => entry.id)).toEqual(['c', 'a']);
  });
});

// Local dates: the helpers count calendar days on the device. 8 December 2026 is a Tuesday.
const at = (day: number, hour = 12, month = 11) => new Date(2026, month, day, hour, 0).getTime();
const NOW = at(8, 13);

describe('H1, H3 · the day of a cooking', () => {
  it.each([
    [at(8, 0), 'today'],
    [at(7, 23), 'yesterday'],
    [at(2), 'week'],
    [at(1), 'date'],
  ] as const)('names %s as %s', (when, day) => {
    expect(cookedDay(when, NOW)).toBe(day);
  });
});

describe('H3 · groups', () => {
  it('cuts this week from Monday, then last week, then months', () => {
    expect(historyGroup(at(7, 0), NOW)).toEqual({ kind: 'thisWeek' });
    expect(historyGroup(at(6, 23), NOW)).toEqual({ kind: 'lastWeek' });
    expect(historyGroup(at(30, 12, 10), NOW)).toEqual({ kind: 'lastWeek' });
    expect(historyGroup(at(29, 12, 10), NOW)).toEqual({ kind: 'month', year: 2026, month: 10 });
  });

  it('keeps the newest-first order inside each group', () => {
    const entries = [at(8), at(7), at(5), at(28, 12, 10), at(21, 12, 10)].map(cookedAt => ({
      cookedAt,
    }));

    const groups = groupHistory(entries, NOW);

    expect(groups.map(group => [group.group.kind, group.entries.length])).toEqual([
      ['thisWeek', 2],
      ['lastWeek', 1],
      ['month', 2],
    ]);
  });
});

describe('H1 · recently cooked', () => {
  it('takes the latest cooking of each recipe, up to the limit', () => {
    const entries = ['soup', 'pasta', 'soup', 'salad', 'cake'].map((recipeId, index) => ({
      id: String(index),
      recipeId,
    }));

    expect(recentCookings(entries, 3).map(entry => entry.id)).toEqual(['0', '1', '3']);
  });
});

describe('F7 · finished cookings', () => {
  it('counts a session with several dishes once', () => {
    expect(finishedCookings([{ sessionId: 's1' }, { sessionId: 's1' }, { sessionId: 's2' }])).toBe(
      2,
    );
    expect(finishedCookings([])).toBe(0);
  });
});

describe('B1, H1, H2, G2 · card photo', () => {
  const full = (id: string, recipeId: string, startedAt: number): HistoryEntry => ({
    ...entry(id, recipeId, startedAt),
    sessionId: id,
    title: recipeId,
    servings: 2,
  });
  const withPhoto = (id: string, recipeId: string, startedAt: number, uri: string) => ({
    ...full(id, recipeId, startedAt),
    photo: { uri, caption: '', isPublic: false },
  });
  const photos = latestCookedPhotos([
    withPhoto('a', 'pasta', 0, 'file:///old.jpg'),
    withPhoto('b', 'pasta', 100 * MIN, 'file:///new.jpg'),
    full('c', 'pasta', 200 * MIN),
    withPhoto('d', 'salad', 50 * MIN, 'file:///salad.jpg'),
  ]);

  it('keeps my newest photo of each dish', () => {
    expect(photos.get('pasta')).toBe('file:///new.jpg');
    expect(photos.get('salad')).toBe('file:///salad.jpg');
  });

  it('shows the cover first, then my photo, then nothing', () => {
    expect(cardPhoto({ id: 'pasta', coverPhoto: 'recipes/cover.jpg' }, photos)).toBe(
      'recipes/cover.jpg',
    );
    expect(cardPhoto({ id: 'pasta' }, photos)).toBe('file:///new.jpg');
    expect(cardPhoto({ id: 'soup' }, photos)).toBeUndefined();
  });
});
