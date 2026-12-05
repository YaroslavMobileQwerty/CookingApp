import { FALLBACK_LANGUAGE, pickLanguage } from '~/shared/i18n/languages';

describe('pickLanguage', () => {
  it('takes the first device language the app ships', () => {
    expect(pickLanguage(['fr', 'de', 'uk'])).toBe('de');
  });

  it('matches by base language, so pt-PT and pt-BR both get pt', () => {
    expect(pickLanguage(['pt-PT'])).toBe('pt');
    expect(pickLanguage(['PT-br'])).toBe('pt');
  });

  it('falls back when no device language is supported', () => {
    expect(pickLanguage(['fr', null])).toBe(FALLBACK_LANGUAGE);
    expect(pickLanguage([])).toBe(FALLBACK_LANGUAGE);
  });
});
