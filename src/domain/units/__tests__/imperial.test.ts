import { toImperial } from '~/domain/units/imperial';

describe('toImperial', () => {
  it('shows weight in ounces, and a pound or more in pounds', () => {
    expect(toImperial({ amount: 100, unit: 'g' })).toEqual({ amount: 3.5, unit: 'oz' });
    expect(toImperial({ amount: 500, unit: 'g' })).toEqual({ amount: 1, unit: 'lb' });
    expect(toImperial({ amount: 1.5, unit: 'kg' })).toEqual({ amount: 3.25, unit: 'lb' });
  });

  it('shows volume in fluid ounces, and a cup or more in cups', () => {
    expect(toImperial({ amount: 100, unit: 'ml' })).toEqual({ amount: 3.5, unit: 'flOz' });
    expect(toImperial({ amount: 1, unit: 'l' })).toEqual({ amount: 4.25, unit: 'cup' });
  });

  it('never rounds a small amount to nothing', () => {
    expect(toImperial({ amount: 5, unit: 'g' })).toEqual({ amount: 0.5, unit: 'oz' });
  });

  it('keeps spoons, cups, pieces, pinches and «до смаку» as they are', () => {
    expect(toImperial({ amount: 2, unit: 'tbsp' })).toEqual({ amount: 2, unit: 'tbsp' });
    expect(toImperial({ amount: 3, unit: 'pcs' })).toEqual({ amount: 3, unit: 'pcs' });
    expect(toImperial({ amount: 1, unit: 'pinch' })).toEqual({ amount: 1, unit: 'pinch' });
    expect(toImperial({ amount: null, unit: 'toTaste' })).toEqual({
      amount: null,
      unit: 'toTaste',
    });
  });
});
