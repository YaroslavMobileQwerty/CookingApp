import { parseAmount, parseIngredientLines } from '~/domain/units/parse';
import type { Unit } from '~/domain/units/types';

const UK_UNITS: Record<string, Unit> = {
  г: 'g',
  гр: 'g',
  кг: 'kg',
  мл: 'ml',
  л: 'l',
  шт: 'pcs',
  'ч. л.': 'tsp',
  'ст. л.': 'tbsp',
  склянка: 'cup',
  дрібка: 'pinch',
  'до смаку': 'toTaste',
};

describe('parseAmount', () => {
  it.each([
    ['2', 2],
    ['0,5', 0.5],
    ['1.25', 1.25],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['', null],
    ['  ', null],
  ])('reads «%s»', (text, expected) => {
    expect(parseAmount(text)).toBe(expected);
  });

  it.each(['abc', '1/0', '0', '-3', '2,5,1'])('refuses «%s»', text => {
    expect(parseAmount(text)).toBeUndefined();
  });
});

describe('parseIngredientLines', () => {
  it('reads «назва — кількість — одиниця» and «назва кількість одиниця»', () => {
    const lines = parseIngredientLines(
      'Борошно — 200 г\n- Молоко 0,5 л\n2. Яйця — 3\nЦукор — 2 ст. л.\nСіль до смаку\nЩось дивне',
      UK_UNITS,
    );

    expect(lines.map(line => line.parsed)).toEqual([
      { name: 'Борошно', amount: 200, unit: 'g' },
      { name: 'Молоко', amount: 0.5, unit: 'l' },
      { name: 'Яйця', amount: 3, unit: 'pcs' },
      { name: 'Цукор', amount: 2, unit: 'tbsp' },
      { name: 'Сіль', amount: null, unit: 'toTaste' },
      null,
    ]);
  });

  it('skips empty lines and keeps the original text for the preview', () => {
    const lines = parseIngredientLines('\n  Масло — 1/2 склянка \n\n', UK_UNITS);

    expect(lines).toEqual([
      { line: 'Масло — 1/2 склянка', parsed: { name: 'Масло', amount: 0.5, unit: 'cup' } },
    ]);
  });

  it('reads a unit without an amount after the dash', () => {
    expect(parseIngredientLines('Перець — до смаку', UK_UNITS)[0]?.parsed).toEqual({
      name: 'Перець',
      amount: null,
      unit: 'toTaste',
    });
  });
});
