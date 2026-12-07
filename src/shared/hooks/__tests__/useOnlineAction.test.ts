import { renderHook } from '@testing-library/react-native';

import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useNetworkStore } from '~/shared/store/network';
import { useToastStore } from '~/shared/store/toast';

jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

describe('useOnlineAction', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useToastStore.setState({ message: null, shownAt: 0 });
  });

  it('runs the action while online', async () => {
    useNetworkStore.setState({ isOnline: true, offlineSince: null });
    const run = jest.fn();
    const { result } = await renderHook(() => useOnlineAction());

    result.current('search', run);

    expect(run).toHaveBeenCalledTimes(1);
    expect(useToastStore.getState().message).toBeNull();
  });

  it('J2 · offline, the action does not run and «Потрібна мережа» shows', async () => {
    useNetworkStore.setState({ isOnline: false, offlineSince: 0 });
    const run = jest.fn();
    const { result } = await renderHook(() => useOnlineAction());

    result.current('ai', run);

    expect(run).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('offline_action_blocked', { action: 'ai' });
    expect(useToastStore.getState().message).toBe('Потрібна мережа');
  });
});
