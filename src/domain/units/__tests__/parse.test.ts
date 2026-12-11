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

// The spoken spellings the screen adds from `editor.ingredients.pasteUnitWords`.
const UK_WORDS: Record<string, Unit> = {
  ...UK_UNITS,
  грам: 'g',
  грамів: 'g',
  кілограм: 'kg',
  'столова ложка': 'tbsp',
  'столові ложки': 'tbsp',
  'чайна ложка': 'tsp',
  щіпка: 'pinch',
  'за смаком': 'toTaste',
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
      { name: 'Щось дивне', amount: null, unit: 'pcs' },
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

  it('reads the list from the bug report: spoken units, names alone, a heading', () => {
    const lines = parseIngredientLines(
      'Салат 200 грам\nТомат\nПерець солодкий\n\nЗаправка:\nЙогурт грецький + гірчиця в зернах 2:1',
      UK_WORDS,
    );

    expect(lines).toEqual([
      { line: 'Салат 200 грам', parsed: { name: 'Салат', amount: 200, unit: 'g' } },
      { line: 'Томат', parsed: { name: 'Томат', amount: null, unit: 'pcs' } },
      { line: 'Перець солодкий', parsed: { name: 'Перець солодкий', amount: null, unit: 'pcs' } },
      { line: 'Заправка:', parsed: null, isHeading: true },
      {
        line: 'Йогурт грецький + гірчиця в зернах 2:1',
        parsed: { name: 'Йогурт грецький + гірчиця в зернах 2:1', amount: null, unit: 'pcs' },
      },
    ]);
  });

  it.each([
    ['200 г борошна', { name: 'борошна', amount: 200, unit: 'g' }],
    ['2 яйця', { name: 'яйця', amount: 2, unit: 'pcs' }],
    ['1 столова ложка олії', { name: 'олії', amount: 1, unit: 'tbsp' }],
    ['2 гірчиці', { name: 'гірчиці', amount: 2, unit: 'pcs' }],
    ['Борошно: 200 г', { name: 'Борошно', amount: 200, unit: 'g' }],
    ['Борошно—200г.', { name: 'Борошно', amount: 200, unit: 'g' }],
    ['Борошно 200гр', { name: 'Борошно', amount: 200, unit: 'g' }],
    ['Цукор 2 ч.л.', { name: 'Цукор', amount: 2, unit: 'tsp' }],
    ['Молоко ½ склянка', { name: 'Молоко', amount: 0.5, unit: 'cup' }],
    ['Масло 1½ склянка', { name: 'Масло', amount: 1.5, unit: 'cup' }],
    ['Яйця 2-3 шт', { name: 'Яйця', amount: 3, unit: 'pcs' }],
    ['Яйця 2–3', { name: 'Яйця', amount: 3, unit: 'pcs' }],
    ['• Сіль за смаком', { name: 'Сіль', amount: null, unit: 'toTaste' }],
    ['Перець — за смаком', { name: 'Перець', amount: null, unit: 'toTaste' }],
    ['Борошно (просіяне) 1 кілограм', { name: 'Борошно (просіяне)', amount: 1, unit: 'kg' }],
  ])('reads «%s»', (text, expected) => {
    expect(parseIngredientLines(text, UK_WORDS)[0]?.parsed).toEqual(expected);
  });

  it('leaves a line without letters unread', () => {
    expect(parseIngredientLines('— 200 —', UK_WORDS)[0]?.parsed).toBeNull();
  });
});
