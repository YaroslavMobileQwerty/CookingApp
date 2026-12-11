import { renderHook, waitFor } from '@testing-library/react-native';
import * as Linking from 'expo-linking';

import { recipe, timerStep } from '~/domain/recipe/__tests__/fixtures';
import { markNotificationsRead } from '~/shared/api/people';
import { FEATURES } from '~/shared/config/features';
import { useCookingLifecycle } from '~/shared/hooks/useCookingLifecycle';
import { track } from '~/shared/services/analytics';
import { liveActivityUrl } from '~/shared/services/liveActivity';
import {
  type NotificationResponse,
  registerOngoingChannel,
  registerTimerActions,
  subscribeNotificationResponses,
} from '~/shared/services/notifications';
import { AppState } from 'react-native';

import i18n from '~/shared/i18n';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { useToastStore } from '~/shared/store/toast';

const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: mockNavigate }),
  useRootNavigationState: () => ({ key: 'root' }),
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));
jest.mock('~/shared/api/people', () => ({
  markNotificationsRead: jest.fn(() => Promise.resolve(1)),
}));
jest.mock('~/shared/services/notifications', () => ({
  registerTimerActions: jest.fn(),
  setForegroundPresentation: jest.fn(),
  subscribeNotificationResponses: jest.fn(() => () => {}),
  scheduleTimerNotification: jest.fn(),
  cancelTimerNotification: jest.fn(),
  scheduleReminderNotifications: jest.fn(),
  cancelReminderNotifications: jest.fn(),
  cancelAllCookingNotifications: jest.fn(),
  showOngoingTimers: jest.fn(),
  hideOngoingTimers: jest.fn(),
  registerOngoingChannel: jest.fn(),
}));
jest.mock('~/shared/services/sound', () => ({
  configureSilentMode: jest.fn(),
  setAlarmQueue: jest.fn(),
  stopAlarm: jest.fn(),
  playOnce: jest.fn(),
}));
jest.mock('~/shared/services/haptics', () => ({
  feedback: jest.fn(),
  startAlarmVibration: jest.fn(),
  stopAlarmVibration: jest.fn(),
  reminderVibration: jest.fn(),
}));
jest.mock('~/shared/services/keepAwake', () => ({
  keepScreenOn: jest.fn(),
  releaseScreen: jest.fn(),
}));

const pasta = recipe('pasta', [timerStep('boil', 600)]);

const respond = (response: NotificationResponse) => {
  const listener = jest.mocked(subscribeNotificationResponses).mock.calls.at(-1)?.[0];
  listener?.(response);
};

describe('useCookingLifecycle', () => {
  // Set by the tests of what waits for the community.
  let community: { restore: () => void } | undefined;

  let sessionId = '';

  beforeEach(() => {
    jest.clearAllMocks();
    useCookingSessionStore.getState().clear();
    sessionId = useCookingSessionStore.getState().start({
      recipes: [{ recipe: pasta, servings: 2 }],
      doneStepIds: [],
      checkedItems: 0,
      notificationsEnabled: true,
    });
    useCookingSessionStore.getState().startTimer('boil');
  });

  afterEach(() => {
    community?.restore();
    community = undefined;
    useCookingSessionStore.getState().clear();
    jest.useRealTimers();
  });

  it('F2 · a launch with an unfinished session opens F2', async () => {
    await renderHook(() => useCookingLifecycle());

    expect(mockNavigate).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]',
      params: { sessionId },
    });
    expect(track).toHaveBeenCalledWith('cooking_session_restored', expect.any(Object));
    expect(registerTimerActions).toHaveBeenCalled();
  });

  it('F9 · «Готово» in the notification acknowledges the timer without opening the app', async () => {
    await renderHook(() => useCookingLifecycle());
    mockNavigate.mockClear();
    // The notification arrives when the timer reaches zero.
    jest.useFakeTimers({ now: Date.now() + 601_000 });

    respond({ data: { kind: 'timer', stepId: 'boil' }, push: null, action: 'acknowledge' });

    expect(useCookingSessionStore.getState().session?.steps.boil?.status).toBe('done');
    expect(track).toHaveBeenCalledWith(
      'timer_acknowledged',
      expect.objectContaining({ source: 'notification' }),
    );
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('F4 · a timer ringing away from F2 and the home screen shows a toast once', async () => {
    await i18n.changeLanguage('uk');
    Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });
    useToastStore.getState().hide();
    useCookingSessionStore.getState().setAlarmSurface('other');
    await renderHook(() => useCookingLifecycle());

    useCookingSessionStore.setState({ rang: ['boil'] });
    expect(useToastStore.getState().message).toMatch(/^Таймер завершено: /);

    useToastStore.getState().hide();
    useCookingSessionStore.setState({ rang: ['boil'], maxConcurrentTimers: 2 });
    expect(useToastStore.getState().message).toBeNull();
  });

  it('F4 · on F2 a ringing timer shows no toast', async () => {
    useToastStore.getState().hide();
    useCookingSessionStore.getState().setAlarmSurface('cooking');
    await renderHook(() => useCookingLifecycle());

    useCookingSessionStore.setState({ rang: ['boil'] });
    expect(useToastStore.getState().message).toBeNull();
  });

  it('F9 · «+1 хв» extends the timer', async () => {
    await renderHook(() => useCookingLifecycle());
    const before = useCookingSessionStore.getState().session?.steps.boil?.endsAt ?? 0;

    respond({ data: { kind: 'timer', stepId: 'boil' }, push: null, action: 'extend' });

    expect(useCookingSessionStore.getState().session?.steps.boil?.endsAt).toBe(before + 60_000);
  });

  it('F9 · a tap on the notification opens F2 with the block expanded', async () => {
    await renderHook(() => useCookingLifecycle());
    mockNavigate.mockClear();

    respond({ data: { kind: 'timer', stepId: 'boil' }, push: null, action: 'default' });

    expect(track).toHaveBeenCalledWith('notification_opened', {
      type: 'timer_done',
      step_id: 'boil',
    });
    expect(mockNavigate).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]',
      params: { sessionId, expanded: '1' },
    });
  });

  it('F9 · a tap on the Live Activity reports the timers running', async () => {
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(liveActivityUrl(sessionId));
    await renderHook(() => useCookingLifecycle());

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('live_activity_opened', { timers_running: 1 }),
    );
  });

  it('F9 · the Android ongoing notification registers its channel in the current language', async () => {
    await renderHook(() => useCookingLifecycle());

    expect(registerOngoingChannel).toHaveBeenCalledWith(expect.any(String));
  });

  it('F9 · ongoing «Готово» on a running timer finishes it early', async () => {
    await renderHook(() => useCookingLifecycle());

    respond({ data: { kind: 'ongoing', stepId: 'boil' }, push: null, action: 'acknowledge' });

    expect(useCookingSessionStore.getState().session?.steps.boil?.status).toBe('done');
    expect(track).toHaveBeenCalledWith('timer_finished_early', expect.any(Object));
  });

  it('F9 · ongoing «Готово» on a ringing timer acknowledges it', async () => {
    await renderHook(() => useCookingLifecycle());
    jest.useFakeTimers({ now: Date.now() + 601_000 });

    respond({ data: { kind: 'ongoing', stepId: 'boil' }, push: null, action: 'acknowledge' });

    expect(track).toHaveBeenCalledWith(
      'timer_acknowledged',
      expect.objectContaining({ source: 'notification' }),
    );
  });

  it('F9 · ongoing «+1 хв» extends the timer, a tap opens F2 expanded', async () => {
    await renderHook(() => useCookingLifecycle());
    mockNavigate.mockClear();
    const before = useCookingSessionStore.getState().session?.steps.boil?.endsAt ?? 0;

    respond({ data: { kind: 'ongoing', stepId: 'boil' }, push: null, action: 'extend' });
    respond({ data: { kind: 'ongoing', stepId: 'boil' }, push: null, action: 'default' });

    expect(useCookingSessionStore.getState().session?.steps.boil?.endsAt).toBe(before + 60_000);
    expect(track).toHaveBeenCalledWith('notification_opened', {
      type: 'timers_ongoing',
      step_id: 'boil',
    });
    expect(mockNavigate).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]',
      params: { sessionId, expanded: '1' },
    });
  });

  it('a tap on a push about the community does nothing while it is off', async () => {
    await renderHook(() => useCookingLifecycle());
    mockNavigate.mockClear();

    respond({
      data: null,
      push: {
        notificationId: '0c7e2d9a-3b4f-4a8e-8a40-5f5a3c2b1d10',
        kind: 'friend_request',
        actorId: '6a1f6a2e-1b8c-4c55-9f2e-2d7d7d1b9c01',
        recipeId: null,
        targetId: null,
      },
      action: 'default',
    });

    expect(markNotificationsRead).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('a tap on a push about a friend request opens I2 and reads the record (припущення)', async () => {
    community = jest.replaceProperty(FEATURES, 'community', true);
    await renderHook(() => useCookingLifecycle());
    mockNavigate.mockClear();
    const actorId = '6a1f6a2e-1b8c-4c55-9f2e-2d7d7d1b9c01';

    respond({
      data: null,
      push: {
        notificationId: '0c7e2d9a-3b4f-4a8e-8a40-5f5a3c2b1d10',
        kind: 'friend_request',
        actorId,
        recipeId: null,
        targetId: null,
      },
      action: 'default',
    });

    expect(track).toHaveBeenCalledWith('notification_item_tapped', { type: 'friend_request' });
    expect(markNotificationsRead).toHaveBeenCalledWith(['0c7e2d9a-3b4f-4a8e-8a40-5f5a3c2b1d10']);
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: '/user/[id]', params: { id: actorId } });
  });
});
