import notifee, { EventType } from '@notifee/react-native';
import { Platform } from 'react-native';

import {
  handleOngoingEvent,
  hideOngoingTimers,
  registerOngoingChannel,
  registerOngoingService,
  registerTimerActions,
  showOngoingTimers,
  subscribeNotificationResponses,
} from '~/shared/services/notifications';

jest.mock('expo-notifications', () => ({
  setNotificationCategoryAsync: jest.fn(() => Promise.resolve()),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const NOW = 1_800_000_000_000;
const copy = {
  title: 'Ідуть 2 таймери',
  body: 'яйця — до 19:25',
  stepId: 'quick-1',
  endsAt: NOW + 60_000,
};

const setOS = (os: 'ios' | 'android') =>
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

// F9 · «Постійне сповіщення Android» (plan 5.3, П20): a notifee foreground service, Android only.
describe('ongoing timers notification', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: NOW });
  });
  afterEach(() => jest.useRealTimers());
  afterAll(() => setOS(originalOS as 'ios' | 'android'));

  it('on Android counts down to the focus timer and shows the next copy when it ends', async () => {
    setOS('android');
    registerOngoingService();
    await registerTimerActions({ acknowledge: 'Готово', extend: '+1 хв' });

    await registerOngoingChannel('Таймери, що йдуть');
    await showOngoingTimers(copy, { ...copy, body: 'яйця — пора зняти', at: NOW + 60_000 });

    expect(notifee.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'cooking-ongoing',
        name: 'Таймери, що йдуть',
        vibration: false,
      }),
    );
    expect(notifee.displayNotification).toHaveBeenCalledTimes(1);
    expect(jest.mocked(notifee.displayNotification).mock.calls[0]?.[0]).toMatchObject({
      id: 'ongoing',
      title: copy.title,
      data: { kind: 'ongoing', stepId: 'quick-1' },
      android: {
        channelId: 'cooking-ongoing',
        asForegroundService: true,
        ongoing: true,
        showChronometer: true,
        chronometerDirection: 'down',
        timestamp: copy.endsAt,
        actions: [
          { title: 'Готово', pressAction: { id: 'acknowledge' } },
          { title: '+1 хв', pressAction: { id: 'extend' } },
        ],
      },
    });

    // The service started (notifee calls its runner); from now on copies only update it.
    const runner = jest.mocked(notifee.registerForegroundService).mock.calls[0]?.[0];
    void runner?.({} as never);
    jest.advanceTimersByTime(60_000);
    expect(notifee.displayNotification).toHaveBeenCalledTimes(2);
    expect(jest.mocked(notifee.displayNotification).mock.calls[1]?.[0]).toMatchObject({
      body: 'яйця — пора зняти',
      android: { asForegroundService: false, ongoing: true, showChronometer: true },
    });

    await hideOngoingTimers();
    expect(notifee.stopForegroundService).toHaveBeenCalled();
    expect(notifee.cancelNotification).toHaveBeenCalledWith('ongoing');
  });

  it('shows a copy from before the labels were registered again, with its buttons', async () => {
    setOS('android');
    await registerTimerActions({ acknowledge: '', extend: '' });
    await showOngoingTimers(copy, null);
    expect(jest.mocked(notifee.displayNotification).mock.calls[0]?.[0]).toMatchObject({
      android: { actions: [] },
    });

    await registerTimerActions({ acknowledge: 'Готово', extend: '+1 хв' });

    expect(notifee.displayNotification).toHaveBeenCalledTimes(2);
    expect(jest.mocked(notifee.displayNotification).mock.calls[1]?.[0]).toMatchObject({
      title: copy.title,
      android: { actions: [{ title: 'Готово' }, { title: '+1 хв' }] },
    });
    await hideOngoingTimers();
  });

  it('hands the notification buttons to the same listeners as the other timer notifications', () => {
    setOS('android');
    const listener = jest.fn();
    const unsubscribe = subscribeNotificationResponses(listener);

    handleOngoingEvent({
      type: EventType.ACTION_PRESS,
      detail: {
        notification: { data: { kind: 'ongoing', stepId: 'quick-1' } },
        pressAction: { id: 'extend' },
      },
    });

    expect(listener).toHaveBeenCalledWith({
      data: { kind: 'ongoing', stepId: 'quick-1' },
      push: null,
      action: 'extend',
    });
    unsubscribe();
  });

  it('does nothing on iOS', async () => {
    setOS('ios');

    await registerOngoingChannel('Таймери');
    await showOngoingTimers(copy, null);
    await hideOngoingTimers();

    expect(notifee.createChannel).not.toHaveBeenCalled();
    expect(notifee.displayNotification).not.toHaveBeenCalled();
    expect(notifee.stopForegroundService).not.toHaveBeenCalled();
  });
});
