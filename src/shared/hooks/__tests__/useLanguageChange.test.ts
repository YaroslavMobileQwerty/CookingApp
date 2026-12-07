import { renderHook } from '@testing-library/react-native';
import { getLocales } from 'expo-localization';

import { useLanguageChange } from '~/shared/hooks/useLanguageChange';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { usePreferencesStore } from '~/shared/store/preferences';

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'uk' }]),
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const deviceLanguage = (languageCode: string) =>
  jest.mocked(getLocales).mockReturnValue([{ languageCode } as ReturnType<typeof getLocales>[0]]);

describe('useLanguageChange', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await i18n.changeLanguage('uk');
  });

  it('records the first language without reporting a change', async () => {
    usePreferencesStore.setState({ lastLanguage: null });
    deviceLanguage('uk');

    await renderHook(() => useLanguageChange());

    expect(usePreferencesStore.getState().lastLanguage).toBe('uk');
    expect(track).not.toHaveBeenCalled();
  });

  it('I5 · «Мова» · a language changed in the system settings switches the copy and is reported', async () => {
    usePreferencesStore.setState({ lastLanguage: 'uk' });
    deviceLanguage('de');

    await renderHook(() => useLanguageChange());

    expect(i18n.language).toBe('de');
    expect(track).toHaveBeenCalledWith('setting_changed', { key: 'language', value: 'de' });
    expect(usePreferencesStore.getState().lastLanguage).toBe('de');
  });
});
