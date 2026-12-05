import { renderHook } from '@testing-library/react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';

import { useAppFonts } from '~/shared/hooks/useAppFonts';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
}));

const mockUseFonts = jest.mocked(useFonts);

describe('useAppFonts', () => {
  beforeEach(() => {
    jest.mocked(SplashScreen.hide).mockClear();
  });

  it('registers the theme font families', async () => {
    mockUseFonts.mockReturnValue([false, null]);

    await renderHook(() => useAppFonts());

    expect(Object.keys(mockUseFonts.mock.calls[0]?.[0] ?? {})).toEqual([
      'Literata-Regular',
      'Literata-SemiBold',
      'Literata-Bold',
      'Literata-Italic',
      'Caveat-Medium',
      'Caveat-Bold',
    ]);
  });

  it('keeps the splash screen while fonts load', async () => {
    mockUseFonts.mockReturnValue([false, null]);

    const { result } = await renderHook(() => useAppFonts());

    expect(result.current).toBe(false);
    expect(SplashScreen.hide).not.toHaveBeenCalled();
  });

  it('hides the splash screen once fonts are loaded', async () => {
    mockUseFonts.mockReturnValue([true, null]);

    const { result } = await renderHook(() => useAppFonts());

    expect(result.current).toBe(true);
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  });

  it('opens the app with the system font when loading fails', async () => {
    const error = new Error('font missing');
    mockUseFonts.mockReturnValue([false, error]);
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = await renderHook(() => useAppFonts());

    expect(result.current).toBe(true);
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalledWith('Fonts failed to load', error);
    consoleError.mockRestore();
  });
});
