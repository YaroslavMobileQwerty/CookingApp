import { renderHook } from '@testing-library/react-native';

import { PRIMER_REPEAT_MS } from '~/domain/notifications/primer';
import { useNotificationsPrimer } from '~/shared/hooks/useNotificationsPrimer';
import { reportError } from '~/shared/services/crashReporting';
import { getNotificationsPermission } from '~/shared/services/notifications';
import { useNotificationsPrimerStore } from '~/shared/store/notificationsPrimer';
import { usePreferencesStore } from '~/shared/store/preferences';

jest.mock('~/shared/services/notifications', () => ({ getNotificationsPermission: jest.fn() }));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const askWith = async (permission: Awaited<ReturnType<typeof getNotificationsPermission>>) => {
  jest.mocked(getNotificationsPermission).mockResolvedValue(permission);
  const run = jest.fn();
  const { result } = await renderHook(() => useNotificationsPrimer());
  await result.current(run);
  return run;
};

describe('useNotificationsPrimer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useNotificationsPrimerStore.setState({ request: null });
    usePreferencesStore.setState({ notificationsPrimerShownAt: null });
  });

  it('starts at once when notifications are on', async () => {
    const run = await askWith({ status: 'granted', canAskAgain: true });

    expect(run).toHaveBeenCalledTimes(1);
    expect(useNotificationsPrimerStore.getState().request).toBeNull();
  });

  it('opens A5 the first time, and holds the start until the sheet closes', async () => {
    const run = await askWith({ status: 'undetermined', canAskAgain: true });

    expect(run).not.toHaveBeenCalled();
    expect(useNotificationsPrimerStore.getState().request).toEqual({
      run,
      isBlocked: false,
      openedAt: expect.any(Number),
    });
  });

  it('opens A5 in its settings form when the system will not ask again', async () => {
    const run = await askWith({ status: 'denied', canAskAgain: false });

    expect(useNotificationsPrimerStore.getState().request).toEqual({
      run,
      isBlocked: true,
      openedAt: expect.any(Number),
    });
  });

  it('stays quiet for a week after the last showing', async () => {
    usePreferencesStore.setState({ notificationsPrimerShownAt: Date.now() - PRIMER_REPEAT_MS / 2 });

    const run = await askWith({ status: 'denied', canAskAgain: true });

    expect(run).toHaveBeenCalledTimes(1);
    expect(useNotificationsPrimerStore.getState().request).toBeNull();
  });

  it('never holds cooking back when the check fails', async () => {
    jest.mocked(getNotificationsPermission).mockRejectedValue(new Error('native'));
    const run = jest.fn();
    const { result } = await renderHook(() => useNotificationsPrimer());

    await result.current(run);

    expect(run).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'notifications.primer');
  });
});
