import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  hideOngoingTimers,
  registerOngoingChannel,
  showOngoingTimers,
} from '~/shared/services/notifications';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { LOW: 2 },
  AndroidNotificationPriority: { LOW: 'low' },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('ongoing')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const copy = { title: 'Ідуть 2 таймери', body: 'яйця — до 19:25', stepId: 'quick-1' };

const setOS = (os: 'ios' | 'android') =>
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

// F9 · «Постійне сповіщення Android» (plan 5.3): Android only.
describe('ongoing timers notification', () => {
  const originalOS = Platform.OS;

  beforeEach(() => jest.clearAllMocks());
  afterAll(() => setOS(originalOS as 'ios' | 'android'));

  it('on Android shows a sticky silent notification and schedules the next snapshot', async () => {
    setOS('android');

    await registerOngoingChannel('Таймери, що йдуть');
    await showOngoingTimers(copy, { ...copy, body: 'яйця — пора зняти', at: 1_000 });

    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'cooking-ongoing',
      expect.objectContaining({ name: 'Таймери, що йдуть', sound: null }),
    );
    const calls = jest.mocked(Notifications.scheduleNotificationAsync).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0]?.[0]).toMatchObject({
      identifier: 'ongoing',
      content: {
        title: copy.title,
        sticky: true,
        sound: false,
        data: { kind: 'ongoing', stepId: 'quick-1' },
      },
      trigger: { channelId: 'cooking-ongoing' },
    });
    expect(calls[1]?.[0]).toMatchObject({
      identifier: 'ongoing',
      content: { body: 'яйця — пора зняти' },
      trigger: { type: 'date', channelId: 'cooking-ongoing' },
    });

    await hideOngoingTimers();
    expect(Notifications.dismissNotificationAsync).toHaveBeenCalledWith('ongoing');
  });

  it('does nothing on iOS', async () => {
    setOS('ios');

    await registerOngoingChannel('Таймери');
    await showOngoingTimers(copy, null);
    await hideOngoingTimers();

    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(Notifications.dismissNotificationAsync).not.toHaveBeenCalled();
  });
});
