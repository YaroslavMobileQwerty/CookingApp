import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { Report } from '~/screens/Navigation/RootSheets/sections/Report';
import { blockUser, ModerationError, submitReport } from '~/shared/api/moderation';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useNetworkStore } from '~/shared/store/network';
import { useReportStore } from '~/shared/store/report';
import { useToastStore } from '~/shared/store/toast';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/api/moderation', () => ({
  ...jest.requireActual<object>('~/shared/api/moderation'),
  submitReport: jest.fn(() => Promise.resolve()),
  blockUser: jest.fn(() => Promise.resolve()),
}));

const RECIPE = { kind: 'recipe' as const, id: 'r1', userId: 'author' };

const renderReport = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Report />
    </QueryClientProvider>,
  );

describe('Report (I6)', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ status: 'ready', user: { id: 'me', isAnonymous: true } });
    useNetworkStore.setState({ isOnline: true });
    useToastStore.getState().hide();
    useReportStore.getState().close();
  });

  it('I6 · «Надіслати» waits for a reason; «інше» waits for a comment', async () => {
    useReportStore.getState().open(RECIPE);
    await renderReport();

    expect(screen.getByTestId('report-submit')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('report-reason-other'));
    expect(screen.getByTestId('report-submit')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('report-comment'), 'Скопійовано з блогу');
    expect(screen.getByTestId('report-submit')).toBeEnabled();
  });

  it('I6 · sends the report, thanks, and blocks the author after the confirmation', async () => {
    const onBlocked = jest.fn();
    useReportStore.getState().open(RECIPE, onBlocked);
    await renderReport();

    await fireEvent.press(screen.getByTestId('report-reason-spam'));
    await fireEvent.press(screen.getByTestId('report-submit'));

    await waitFor(() => expect(screen.getByText('Дякуємо, перевіримо')).toBeTruthy());
    expect(submitReport).toHaveBeenCalledWith(RECIPE, 'spam', '');
    expect(track).toHaveBeenCalledWith('report_submitted', {
      target_kind: 'recipe',
      reason: 'spam',
      has_comment: false,
    });

    await fireEvent.press(screen.getByTestId('report-block'));
    expect(screen.getByText('Не бачитимете рецепти й коментарі одне одного')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('report-block-confirm-confirm'));

    await waitFor(() => expect(onBlocked).toHaveBeenCalled());
    expect(blockUser).toHaveBeenCalledWith('me', 'author');
    expect(track).toHaveBeenCalledWith('user_blocked', {
      target_user_id: 'author',
      source: 'report',
    });
    expect(useReportStore.getState().target).toBeNull();
    expect(useToastStore.getState().message).toBe('Автора заблоковано');
  });

  it('I6 · a base recipe has no author to block', async () => {
    useReportStore.getState().open({ kind: 'recipe', id: 'base' });
    await renderReport();

    await fireEvent.press(screen.getByTestId('report-reason-dangerous'));
    await fireEvent.press(screen.getByTestId('report-submit'));

    await waitFor(() => expect(screen.getByTestId('report-done')).toBeTruthy());
    expect(screen.queryByTestId('report-block')).toBeNull();
  });

  it('J2 · offline the report is not sent; a failure keeps the form and says so', async () => {
    useReportStore.getState().open(RECIPE);
    useNetworkStore.setState({ isOnline: false });
    await renderReport();
    await fireEvent.press(screen.getByTestId('report-reason-spam'));

    await fireEvent.press(screen.getByTestId('report-submit'));
    expect(submitReport).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('offline_action_blocked', { action: 'report' });

    useNetworkStore.setState({ isOnline: true });
    jest.mocked(submitReport).mockRejectedValueOnce(new ModerationError('failed'));
    await fireEvent.press(screen.getByTestId('report-submit'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('action_failed', {
        action: 'report',
        error_code: 'failed',
      }),
    );
    expect(screen.getByTestId('report-form')).toBeTruthy();
    expect(useToastStore.getState().message).toBe('Не вдалося надіслати скаргу. Спробуй ще раз');
  });
});
