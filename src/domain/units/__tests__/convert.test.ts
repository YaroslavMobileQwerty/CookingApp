import { normalizeMetric } from '~/domain/units/convert';

describe('normalizeMetric', () => {
  it('moves large metric amounts up a unit', () => {
    expect(normalizeMetric({ amount: 1500, unit: 'g' })).toEqual({ amount: 1.5, unit: 'kg' });
    expect(normalizeMetric({ amount: 1000, unit: 'ml' })).toEqual({ amount: 1, unit: 'l' });
  });

  it('moves small metric amounts down a unit', () => {
    expect(normalizeMetric({ amount: 0.25, unit: 'kg' })).toEqual({ amount: 250, unit: 'g' });
    expect(normalizeMetric({ amount: 0.5, unit: 'l' })).toEqual({ amount: 500, unit: 'ml' });
  });

  it('keeps amounts already in the right unit', () => {
    expect(normalizeMetric({ amount: 999, unit: 'g' })).toEqual({ amount: 999, unit: 'g' });
    expect(normalizeMetric({ amount: 1, unit: 'kg' })).toEqual({ amount: 1, unit: 'kg' });
  });

  it('leaves non-metric units and empty amounts alone', () => {
    expect(normalizeMetric({ amount: 2000, unit: 'tbsp' })).toEqual({ amount: 2000, unit: 'tbsp' });
    expect(normalizeMetric({ amount: null, unit: 'toTaste' })).toEqual({
      amount: null,
      unit: 'toTaste',
    });
  });
});
