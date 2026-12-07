import { formatNumber, formatQuantity } from '~/domain/units/format';

describe('formatNumber', () => {
  it('uses the locale decimal separator', () => {
    expect(formatNumber(0.5, 'uk')).toBe('0,5');
    expect(formatNumber(0.5, 'en')).toBe('0.5');
    expect(formatNumber(1.25, 'de')).toBe('1,25');
    expect(formatNumber(1.25, 'pt')).toBe('1,25');
  });

  it('does not group thousands', () => {
    expect(formatNumber(1500, 'en')).toBe('1500');
  });

  // F2 formats every ingredient once a second; building a formatter each time froze Android.
  it('builds one formatter per locale and precision', () => {
    const build = jest.spyOn(Intl, 'NumberFormat');
    formatNumber(1.5, 'pt', 1);
    formatNumber(2.5, 'pt', 1);
    formatNumber(3.5, 'pt', 1);
    expect(build.mock.calls.length).toBeLessThanOrEqual(1);
    expect(formatNumber(4.5, 'pt', 1)).toBe('4,5');
    build.mockRestore();
  });
});

describe('formatQuantity', () => {
  it('rounds grams and millilitres to whole numbers', () => {
    expect(formatQuantity({ amount: 333.33, unit: 'g' }, 'uk')).toEqual({
      amount: '333',
      unit: 'g',
      count: 333,
    });
  });

  it('keeps up to two decimals elsewhere and drops trailing zeros', () => {
    expect(formatQuantity({ amount: 1.5, unit: 'cup' }, 'uk')).toEqual({
      amount: '1,5',
      unit: 'cup',
      count: 1.5,
    });
    expect(formatQuantity({ amount: 0.3333, unit: 'kg' }, 'en').amount).toBe('0.33');
  });

  it('returns no amount for units without one', () => {
    expect(formatQuantity({ amount: null, unit: 'toTaste' }, 'uk')).toEqual({
      amount: null,
      unit: 'toTaste',
      count: 1,
    });
  });
});
