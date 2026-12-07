import { renderHook } from '@testing-library/react-native';
import { getLocales } from 'expo-localization';

import { EMPTY_TASTES } from '~/domain/tastes/tastes';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import i18n from '~/shared/i18n';
import { usePreferencesStore } from '~/shared/store/preferences';

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'en', measurementSystem: 'metric' }]),
}));

const flour = { amount: 500, unit: 'g' as const };

describe('useCookingFormat · quantity', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    usePreferencesStore.setState({ tastes: EMPTY_TASTES });
  });

  it('shows metric amounts when the user chose metric units', async () => {
    usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, units: 'metric' } });
    const { result } = await renderHook(() => useCookingFormat());

    expect(result.current.quantity(flour)).toBe('500 g');
  });

  it('I5 · converts every amount when the user chose imperial units', async () => {
    usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, units: 'imperial' } });
    const { result } = await renderHook(() => useCookingFormat());

    expect(result.current.quantity(flour)).toBe('1 lb');
  });

  it('follows the device region until the user chooses', async () => {
    jest
      .mocked(getLocales)
      .mockReturnValue([
        { languageCode: 'en', measurementSystem: 'us' } as ReturnType<typeof getLocales>[0],
      ]);
    const { result } = await renderHook(() => useCookingFormat());

    expect(result.current.quantity(flour)).toBe('1 lb');
  });
});
