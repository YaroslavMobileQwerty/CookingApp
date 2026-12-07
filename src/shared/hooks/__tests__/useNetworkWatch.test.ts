import { act, renderHook } from '@testing-library/react-native';

import { useNetworkWatch } from '~/shared/hooks/useNetworkWatch';
import { setAnalyticsContext, track } from '~/shared/services/analytics';
import { setMockOnline } from '~/shared/services/network';
import { useNetworkStore } from '~/shared/store/network';

jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  setAnalyticsContext: jest.fn(),
}));

describe('useNetworkWatch', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: 1_000_000 });
    useNetworkStore.setState({ isOnline: true, offlineSince: null });
  });

  afterEach(() => {
    act(() => setMockOnline(true));
    jest.useRealTimers();
  });

  it('J2 · reports the network going away and coming back with the time offline', async () => {
    await renderHook(() => useNetworkWatch());

    act(() => setMockOnline(false));
    expect(useNetworkStore.getState().isOnline).toBe(false);
    expect(track).toHaveBeenCalledWith('offline_entered');
    expect(setAnalyticsContext).toHaveBeenLastCalledWith({ isOnline: false });

    jest.setSystemTime(1_000_000 + 42_000);
    act(() => setMockOnline(true));

    expect(useNetworkStore.getState().isOnline).toBe(true);
    expect(track).toHaveBeenCalledWith('offline_exited', { offline_sec: 42, queued_actions: 0 });
  });
});
