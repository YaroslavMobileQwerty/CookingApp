import { renderHook } from '@testing-library/react-native';
import { getLocales } from 'expo-localization';

import { changeAppLanguage, useAppLanguage } from '~/shared/hooks/useAppLanguage';
import i18n from '~/shared/i18n';
import { usePreferencesStore } from '~/shared/store/preferences';

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'uk' }]),
}));

const deviceLanguage = (languageCode: string) =>
  jest.mocked(getLocales).mockReturnValue([{ languageCode } as ReturnType<typeof getLocales>[0]]);

describe('useAppLanguage', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await i18n.changeLanguage('uk');
  });

  afterAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it("I5 · «Мова» · the first launch takes the phone's language and records it", async () => {
    usePreferencesStore.setState({ language: null });
    deviceLanguage('de');

    await renderHook(() => useAppLanguage());

    expect(usePreferencesStore.getState().language).toBe('de');
    expect(i18n.language).toBe('de');
  });

  it("I5 · «Мова» · later launches keep the chosen language, whatever the phone's is", async () => {
    usePreferencesStore.setState({ language: 'pt' });
    deviceLanguage('de');

    await renderHook(() => useAppLanguage());

    expect(usePreferencesStore.getState().language).toBe('pt');
    expect(i18n.language).toBe('pt');
  });

  it('I5 · «Мова» · a picked language is kept and applied at once', () => {
    usePreferencesStore.setState({ language: 'uk' });

    changeAppLanguage('en');

    expect(usePreferencesStore.getState().language).toBe('en');
    expect(i18n.language).toBe('en');
  });
});
