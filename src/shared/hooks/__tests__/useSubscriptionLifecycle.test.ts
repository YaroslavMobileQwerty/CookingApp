import { act, renderHook } from '@testing-library/react-native';

import { useSubscriptionLifecycle } from '~/shared/hooks/useSubscriptionLifecycle';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useSubscriptionStore } from '~/shared/store/subscription';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('~/shared/services/purchases', () => ({
  ...jest.requireActual<object>('~/shared/services/purchases'),
  refreshSubscription: jest.fn(() => Promise.resolve()),
}));

describe('useSubscriptionLifecycle', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSubscriptionStore.setState({ activeUntil: null, countedSessions: [], shownOnce: [] });
    usePreferencesStore.setState({ hasPassedOnboarding: false });
  });

  it('J1 · «Після знайомства» opens J1 once at the end of the first run', async () => {
    const { rerender } = await renderHook(() => useSubscriptionLifecycle(true));
    expect(mockPush).not.toHaveBeenCalled();

    await act(async () => usePreferencesStore.setState({ hasPassedOnboarding: true }));
    await rerender({});

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'onboarding' },
    });
    expect(useSubscriptionStore.getState().shownOnce).toContain('onboarding');
  });

  it('J1 · a launch after the first run shows nothing', async () => {
    usePreferencesStore.setState({ hasPassedOnboarding: true });
    await renderHook(() => useSubscriptionLifecycle(true));

    expect(mockPush).not.toHaveBeenCalled();
  });
});
