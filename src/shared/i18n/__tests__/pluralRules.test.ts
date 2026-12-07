import { installPluralRules, selectPlural } from '~/shared/i18n/pluralRules';

describe('selectPlural', () => {
  it('follows the Ukrainian rules', () => {
    expect([1, 21, 101].map(n => selectPlural('uk', n))).toEqual(['one', 'one', 'one']);
    expect([2, 4, 22, 34].map(n => selectPlural('uk', n))).toEqual(['few', 'few', 'few', 'few']);
    expect([0, 5, 6, 11, 12, 14, 25, 111].map(n => selectPlural('uk', n))).toEqual(
      Array(8).fill('many'),
    );
    expect(selectPlural('uk', 1.5)).toBe('other');
  });

  it('follows the English, German and Brazilian Portuguese rules', () => {
    expect(selectPlural('en', 1)).toBe('one');
    expect(selectPlural('en', 0)).toBe('other');
    expect(selectPlural('de-DE', 2)).toBe('other');
    expect(selectPlural('pt-BR', 0)).toBe('one');
    expect(selectPlural('pt', 1)).toBe('one');
    expect(selectPlural('pt', 2)).toBe('other');
    expect(selectPlural('pt', 1_000_000)).toBe('many');
  });

  it('agrees with the engine rules where the engine has them', () => {
    const counts = [0, 1, 2, 3, 5, 11, 12, 21, 22, 25, 100, 101, 1_000_000];
    for (const locale of ['uk', 'en', 'de', 'pt']) {
      const engine = new Intl.PluralRules(locale);
      expect(counts.map(n => selectPlural(locale, n))).toEqual(counts.map(n => engine.select(n)));
    }
  });
});

describe('installPluralRules', () => {
  const original = Intl.PluralRules;

  afterEach(() => {
    Object.defineProperty(Intl, 'PluralRules', {
      value: original,
      configurable: true,
      writable: true,
    });
  });

  it('keeps the engine rules when they exist', () => {
    installPluralRules();

    expect(Intl.PluralRules).toBe(original);
  });

  it('fills in the rules on an engine without them, as Hermes on iOS', () => {
    Object.defineProperty(Intl, 'PluralRules', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    installPluralRules();

    const rules = new Intl.PluralRules('uk');
    expect(rules.select(5)).toBe('many');
    expect(rules.resolvedOptions().pluralCategories).toEqual(['one', 'few', 'many', 'other']);
  });
});
