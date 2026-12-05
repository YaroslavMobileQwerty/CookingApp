import i18n from '~/shared/i18n';

describe('i18n', () => {
  it('uses Ukrainian plural forms', async () => {
    await i18n.changeLanguage('uk');

    expect(i18n.t('units.cup', { count: 1 })).toBe('склянка');
    expect(i18n.t('units.cup', { count: 3 })).toBe('склянки');
    expect(i18n.t('units.cup', { count: 5 })).toBe('склянок');
    expect(i18n.t('units.cup', { count: 0.5 })).toBe('склянки');
  });

  it('switches language', async () => {
    await i18n.changeLanguage('de');

    expect(i18n.t('tabs.book')).toBe('Mein Buch');
  });
});
