import {
  dayKey,
  mealAt,
  pickToday,
  TODAY_COUNT,
  type TodayCandidate,
  type TodayContext,
} from '~/domain/discover/today';

const at = (hour: number, minute = 0, day = 7) => new Date(2026, 11, day, hour, minute).getTime();

const recipe = (id: string, tags: string[] = [], cuisine?: string): TodayCandidate => ({
  id,
  tags,
  ...(cuisine ? { cuisine } : {}),
});

const context = (overrides: Partial<TodayContext> = {}): TodayContext => ({
  meal: 'dinner',
  cuisines: [],
  cooked: new Set(),
  day: '2026-12-07',
  ...overrides,
});

const ids = (list: readonly TodayCandidate[]) => list.map(item => item.id);

describe('mealAt', () => {
  it.each([
    [4, 59, 'dinner'],
    [5, 0, 'breakfast'],
    [10, 59, 'breakfast'],
    [11, 0, 'lunch'],
    [15, 59, 'lunch'],
    [16, 0, 'dinner'],
    [23, 30, 'dinner'],
  ])('%i:%i is %s', (hour, minute, meal) => {
    expect(mealAt(at(hour, minute))).toBe(meal);
  });
});

describe('dayKey', () => {
  it('is the local calendar day', () => {
    expect(dayKey(at(0, 1))).toBe('2026-12-07');
    expect(dayKey(at(23, 59))).toBe('2026-12-07');
    expect(dayKey(new Date(2027, 0, 3, 12).getTime())).toBe('2027-01-03');
  });
});

describe('pickToday', () => {
  it('gives three cards', () => {
    const pool = ['a', 'b', 'c', 'd', 'e'].map(id => recipe(id, ['dinner']));
    expect(pickToday(pool, context())).toHaveLength(TODAY_COUNT);
  });

  it('gives what there is when the pool is small, and nothing for an empty one', () => {
    expect(ids(pickToday([recipe('a')], context()))).toEqual(['a']);
    expect(pickToday([], context())).toEqual([]);
  });

  it('takes each recipe once', () => {
    const pool = [recipe('a'), recipe('a'), recipe('b')];
    expect(ids(pickToday(pool, context())).sort()).toEqual(['a', 'b']);
  });

  it('puts recipes for this meal first', () => {
    const pool = [
      recipe('cake', ['dessert']),
      recipe('stew', ['dinner']),
      recipe('soup', ['soup']),
      recipe('pasta', ['dinner']),
      recipe('porridge', ['breakfast']),
    ];
    expect(ids(pickToday(pool, context({ meal: 'dinner' }), 2)).sort()).toEqual(['pasta', 'stew']);
    expect(ids(pickToday(pool, context({ meal: 'breakfast' }), 1))).toEqual(['porridge']);
    expect(ids(pickToday(pool, context({ meal: 'lunch' }), 1))).toEqual(['soup']);
  });

  it('leaves cooked recipes for last, even when they fit the meal', () => {
    const pool = [recipe('stew', ['dinner']), recipe('cake', ['dessert'])];
    const picked = pickToday(pool, context({ cooked: new Set(['stew']) }));
    expect(ids(picked)).toEqual(['cake', 'stew']);
  });

  it('prefers the A3 cuisines among recipes for the meal', () => {
    const pool = [
      recipe('schnitzel', ['dinner'], 'german'),
      recipe('risotto', ['dinner'], 'italian'),
      recipe('tiramisu', ['dessert'], 'italian'),
      recipe('burger', ['dinner'], 'american'),
    ];
    const picked = pickToday(pool, context({ cuisines: ['italian'] }), 2);
    expect(ids(picked)[0]).toBe('risotto');
    expect(ids(picked)).not.toContain('tiramisu');
  });

  it('keeps the same cards for the whole day, whatever order the pool comes in', () => {
    const pool = Array.from({ length: 20 }, (_, index) => recipe(`r${index}`, ['dinner']));
    const first = ids(pickToday(pool, context()));
    expect(ids(pickToday([...pool].reverse(), context()))).toEqual(first);
  });

  it('changes the cards from one day to the next', () => {
    const pool = Array.from({ length: 20 }, (_, index) => recipe(`r${index}`, ['dinner']));
    const days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map(day =>
      ids(pickToday(pool, context({ day }))).join(','),
    );
    expect(new Set(days).size).toBeGreaterThan(1);
  });
});
