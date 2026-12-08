import { ensureSession } from '~/shared/api/auth';
import { setDevMember } from '~/shared/api/devMember';
import { queryClient } from '~/shared/api/queryClient';
import { setAnalyticsContext } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import { useAuthStore } from '~/shared/store/auth';

jest.mock('~/shared/api/auth', () => ({ ensureSession: jest.fn() }));
jest.mock('~/shared/api/devMember', () => ({ setDevMember: jest.fn(), isDevMember: jest.fn() }));
jest.mock('~/shared/api/queryClient', () => ({
  queryClient: { invalidateQueries: jest.fn(async () => undefined) },
}));
jest.mock('~/shared/services/analytics', () => ({ setAnalyticsContext: jest.fn() }));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

describe('useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.setState({ status: 'idle', user: null });
    jest.clearAllMocks();
  });

  it('becomes ready with the account and tells analytics whether it is a guest', async () => {
    jest.mocked(ensureSession).mockResolvedValue({ id: 'user-1', isAnonymous: true });

    await useAuthStore.getState().start();

    expect(useAuthStore.getState()).toMatchObject({
      status: 'ready',
      user: { id: 'user-1', isAnonymous: true },
    });
    expect(setAnalyticsContext).toHaveBeenCalledWith({ isGuest: true });
  });

  it('does not ask again once ready', async () => {
    jest.mocked(ensureSession).mockResolvedValue({ id: 'user-1', isAnonymous: true });

    await useAuthStore.getState().start();
    await useAuthStore.getState().start();

    expect(ensureSession).toHaveBeenCalledTimes(1);
  });

  it('records a failure and can try again', async () => {
    const offline = new Error('offline');
    jest.mocked(ensureSession).mockRejectedValueOnce(offline);

    await useAuthStore.getState().start();
    expect(useAuthStore.getState().status).toBe('failed');
    expect(reportError).toHaveBeenCalledWith(offline, 'auth.start');

    jest.mocked(ensureSession).mockResolvedValue({ id: 'user-1', isAnonymous: true });
    await useAuthStore.getState().start();
    expect(useAuthStore.getState().status).toBe('ready');
  });

  it('takes the account a sign-in linked and stops being a guest', () => {
    useAuthStore.getState().setUser({ id: 'user-1', isAnonymous: false });

    expect(useAuthStore.getState()).toMatchObject({
      status: 'ready',
      user: { id: 'user-1', isAnonymous: false },
    });
    expect(setAnalyticsContext).toHaveBeenCalledWith({ isGuest: false });
  });

  it('turns the mock profile on: the account is read again and every query starts over', async () => {
    jest.mocked(ensureSession).mockResolvedValue({ id: 'user-1', isAnonymous: false });

    await useAuthStore.getState().setMockProfile(true);

    expect(setDevMember).toHaveBeenCalledWith(true);
    expect(useAuthStore.getState().user).toEqual({ id: 'user-1', isAnonymous: false });
    expect(queryClient.invalidateQueries).toHaveBeenCalledTimes(1);
  });
});
