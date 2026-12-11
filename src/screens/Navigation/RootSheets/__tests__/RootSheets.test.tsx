import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { RootSheets } from '~/screens/Navigation/RootSheets';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import {
  getNotificationsPermission,
  openAppSettings,
  requestNotificationsPermission,
} from '~/shared/services/notifications';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useDraftsStore } from '~/shared/store/drafts';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';
import { useNotificationsPrimerStore } from '~/shared/store/notificationsPrimer';
import { usePreferencesStore } from '~/shared/store/preferences';

const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => '/' }));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/api/client', () => ({ getSupabase: () => null }));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
  setAnalyticsContext: jest.fn(),
}));
jest.mock('~/shared/services/notifications', () => ({
  getNotificationsPermission: jest.fn(),
  requestNotificationsPermission: jest.fn(),
  openAppSettings: jest.fn(),
}));

const NO_GC = { gcTime: Infinity };

const renderSheets = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <RootSheets />
    </QueryClientProvider>,
  );

describe('RootSheets', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
    useAuthGateStore.setState({ request: null });
    useNotificationsPrimerStore.setState({ request: null });
    usePreferencesStore.setState({ notificationsPrimerShownAt: null });
  });

  describe('auth gate', () => {
    it('README · a guest action opens A4 with its reason and reports it', async () => {
      await renderSheets();

      await act(() => useAuthGateStore.getState().open('comment_post', jest.fn()));

      expect(screen.getByText('Щоб коментувати, увійди')).toBeTruthy();
      expect(track).toHaveBeenCalledWith('auth_gate_shown', { action: 'comment_post' });
    });

    it('README · closing A4 drops the action', async () => {
      const run = jest.fn();
      await renderSheets();
      await act(() => useAuthGateStore.getState().open('comment_post', run));

      // The sheet mock renders closed sheets too; A4 is the first one under the root.
      const [closeA4] = screen.getAllByRole('button', { name: 'Закрити' });
      if (closeA4) await fireEvent.press(closeA4);

      expect(track).toHaveBeenCalledWith('auth_gate_dismissed', { action: 'comment_post' });
      expect(run).not.toHaveBeenCalled();
      expect(useAuthGateStore.getState().request).toBeNull();
    });
  });

  describe('recipe create', () => {
    beforeEach(() => {
      useDraftsStore.setState({ byId: {} });
      useRecipeCreateStore.setState({ source: null });
      mockRouter.push.mockClear();
    });

    it('E1 · «Написати самому» creates an empty draft and opens E2', async () => {
      await renderSheets();
      await act(() => useRecipeCreateStore.getState().open('book'));
      expect(track).toHaveBeenCalledWith('recipe_create_opened', { source: 'book' });

      await fireEvent.press(screen.getByTestId('recipe-create-manual'));

      const [draft] = Object.values(useDraftsStore.getState().byId);
      expect(draft).toMatchObject({ method: 'manual', step: 'basics', title: '' });
      expect(track).toHaveBeenCalledWith('recipe_create_method_selected', { method: 'manual' });
      expect(track).toHaveBeenCalledWith('recipe_draft_created', { method: 'manual' });
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: '/editor/[id]/basics',
        params: { id: draft?.id },
      });
      expect(useRecipeCreateStore.getState().source).toBeNull();
    });

    it('E1 · «Продовжити чернетку» opens the editor on the step where the author stopped', async () => {
      useDraftsStore.setState({
        byId: {
          d1: {
            id: 'd1',
            method: 'manual',
            step: 'ingredients',
            createdAt: 1,
            updatedAt: 2,
            title: 'Борщ',
            description: '',
            servings: 2,
            visibility: 'private',
            locale: 'uk',
            ingredients: [],
            ingredientGroups: [],
            tracks: [],
            steps: [],
          },
        },
      });
      await renderSheets();
      await act(() => useRecipeCreateStore.getState().open('home'));

      await fireEvent.press(screen.getByTestId('recipe-create-resume'));
      await fireEvent.press(screen.getByTestId('recipe-create-draft-d1'));

      expect(track).toHaveBeenCalledWith('recipe_draft_resumed', { recipe_id: 'd1' });
      expect(mockRouter.push).toHaveBeenNthCalledWith(1, {
        pathname: '/editor/[id]/basics',
        params: { id: 'd1' },
      });
      expect(mockRouter.push).toHaveBeenNthCalledWith(2, {
        pathname: '/editor/[id]/ingredients',
        params: { id: 'd1' },
      });
    });

    it('E1 · «Згенерувати з AI» opens E6 without a draft', async () => {
      await renderSheets();
      await act(() => useRecipeCreateStore.getState().open('book'));

      await fireEvent.press(screen.getByTestId('recipe-create-ai'));

      expect(mockRouter.push).toHaveBeenCalledWith('/generate');
      expect(useDraftsStore.getState().byId).toEqual({});
    });

    it('E1 · «З посилання» is not offered in the first release', async () => {
      await renderSheets();
      await act(() => useRecipeCreateStore.getState().open('book'));

      expect(screen.getByTestId('recipe-create-manual')).toBeOnTheScreen();
      expect(screen.queryByTestId('recipe-create-link')).toBeNull();
    });
  });

  describe('notifications primer', () => {
    it('A5 · «Увімкнути сповіщення» asks the system, reports the answer and starts cooking', async () => {
      jest.mocked(requestNotificationsPermission).mockResolvedValue('granted');
      const run = jest.fn();
      await renderSheets();
      await act(() => useNotificationsPrimerStore.getState().open(run, false));
      expect(usePreferencesStore.getState().notificationsPrimerShownAt).toEqual(expect.any(Number));

      await fireEvent.press(screen.getByTestId('notifications-primer-enable'));

      await waitFor(() => expect(run).toHaveBeenCalledTimes(1));
      expect(track).toHaveBeenCalledWith('notifications_primer_accepted');
      expect(track).toHaveBeenCalledWith('notifications_permission_result', {
        permission_status: 'granted',
      });
      expect(useNotificationsPrimerStore.getState().request).toBeNull();
    });

    it('A5 · «Не зараз» starts cooking without asking', async () => {
      const run = jest.fn();
      await renderSheets();
      await act(() => useNotificationsPrimerStore.getState().open(run, false));

      await fireEvent.press(screen.getByTestId('notifications-primer-not-now'));

      expect(track).toHaveBeenCalledWith('notifications_primer_dismissed');
      expect(requestNotificationsPermission).not.toHaveBeenCalled();
      expect(run).toHaveBeenCalledTimes(1);
    });

    it('A5 · after a refusal it opens the settings and closes once notifications are on', async () => {
      jest.mocked(openAppSettings).mockResolvedValue();
      jest.mocked(getNotificationsPermission).mockResolvedValue({
        status: 'granted',
        canAskAgain: true,
      });
      let onAppState: ((state: AppStateStatus) => void) | undefined;
      jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
        onAppState = listener;
        return { remove: jest.fn() };
      });
      const run = jest.fn();
      await renderSheets();
      await act(() => useNotificationsPrimerStore.getState().open(run, true));

      await fireEvent.press(screen.getByTestId('notifications-primer-settings'));
      expect(track).toHaveBeenCalledWith('notifications_settings_opened', {
        source: 'sheet_notifications_primer',
      });
      expect(openAppSettings).toHaveBeenCalledTimes(1);

      await act(async () => onAppState?.('active'));

      await waitFor(() => expect(run).toHaveBeenCalledTimes(1));
      expect(useNotificationsPrimerStore.getState().request).toBeNull();
    });
  });
});
