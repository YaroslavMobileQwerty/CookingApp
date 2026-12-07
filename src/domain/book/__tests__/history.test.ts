import { cookingStartedAt, entryNotes, type HistoryEntry, putEntries } from '~/domain/book/history';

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
