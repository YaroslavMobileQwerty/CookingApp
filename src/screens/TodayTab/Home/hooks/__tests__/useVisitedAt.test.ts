import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useVisitedAt } from '~/screens/TodayTab/Home/hooks/useVisitedAt';

let mockTabPress: (() => void) | null = null;
let mockIsFocused = false;
jest.mock('expo-router', () => ({
  useNavigation: () => ({
    addListener: (_event: string, listener: () => void) => {
      mockTabPress = listener;
      return () => undefined;
    },
    isFocused: () => mockIsFocused,
  }),
}));

describe('useVisitedAt', () => {
  let appStateListener: ((state: AppStateStatus) => void) | null = null;

  beforeEach(() => {
    jest.useFakeTimers({ now: 1_000 });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      appStateListener = listener as (state: AppStateStatus) => void;
      return { remove: () => undefined };
    });
    Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });
  });

  afterEach(() => jest.useRealTimers());

  it('is a new visit after a tap on the tab from another tab and after the background', async () => {
    const { result } = await renderHook(() => useVisitedAt());
    expect(result.current).toBe(1_000);

    jest.setSystemTime(2_000);
    mockIsFocused = true;
    await act(() => mockTabPress?.());
    expect(result.current).toBe(1_000);

    mockIsFocused = false;
    await act(() => mockTabPress?.());
    expect(result.current).toBe(2_000);

    jest.setSystemTime(3_000);
    await act(() => {
      appStateListener?.('background');
      appStateListener?.('active');
    });
    expect(result.current).toBe(3_000);
  });
});
