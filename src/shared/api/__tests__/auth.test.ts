import {
  AuthCancelledError,
  ensureSession,
  getAccountDetails,
  linkWithProvider,
  signOut,
} from '~/shared/api/auth';
import { getSupabase } from '~/shared/api/client';
import { isDevMember, setDevMember } from '~/shared/api/devMember';
import { getConfig } from '~/shared/config/environment';
import { nativeSignIn } from '~/shared/services/nativeSignIn';
import { storage } from '~/shared/services/storage';

jest.mock('~/shared/api/client', () => ({ getSupabase: jest.fn() }));
jest.mock('~/shared/services/nativeSignIn', () => ({
  nativeSignIn: jest.fn(),
  forgetNativeSignIn: jest.fn(async () => undefined),
}));
jest.mock('~/shared/config/environment', () => ({
  getConfig: jest.fn(() => ({ appEnv: 'development', appVersion: '0.0.0' })),
}));

const fakeSupabase = ({
  storedUser,
  signInError,
}: {
  storedUser?: { id: string; is_anonymous?: boolean };
  signInError?: Error;
}) => {
  const auth = {
    getSession: jest.fn().mockResolvedValue({
      data: { session: storedUser ? { user: storedUser } : null },
      error: null,
    }),
    signInAnonymously: jest
      .fn()
      .mockResolvedValue(
        signInError
          ? { data: { user: null }, error: signInError }
          : { data: { user: { id: 'new-user' } }, error: null },
      ),
  };
  jest.mocked(getSupabase).mockReturnValue({ auth } as unknown as ReturnType<typeof getSupabase>);
  return auth;
};

describe('ensureSession', () => {
  it('creates an anonymous account on the first launch', async () => {
    const auth = fakeSupabase({});

    await expect(ensureSession()).resolves.toEqual({ id: 'new-user', isAnonymous: true });
    expect(auth.signInAnonymously).toHaveBeenCalledTimes(1);
  });

  it('keeps the stored account on later launches, without a request', async () => {
    const auth = fakeSupabase({ storedUser: { id: 'stored-user', is_anonymous: true } });

    await expect(ensureSession()).resolves.toEqual({ id: 'stored-user', isAnonymous: true });
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it('reports a linked account as not anonymous', async () => {
    fakeSupabase({ storedUser: { id: 'linked-user', is_anonymous: false } });

    await expect(ensureSession()).resolves.toEqual({ id: 'linked-user', isAnonymous: false });
  });

  it('shows the anonymous account as signed in while the mock profile is on, in development', async () => {
    const auth = fakeSupabase({ storedUser: { id: 'stored-user', is_anonymous: true } });
    setDevMember(true);

    await expect(ensureSession()).resolves.toEqual({ id: 'stored-user', isAnonymous: false });

    // «Вийти» only turns the mock profile off: the account under it stays.
    await expect(signOut()).resolves.toEqual({ id: 'stored-user', isAnonymous: true });
    expect(isDevMember()).toBe(false);
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it('ignores the mock profile in a release build', async () => {
    fakeSupabase({ storedUser: { id: 'stored-user', is_anonymous: true } });
    setDevMember(true);
    jest.mocked(getConfig).mockReturnValue({ appEnv: 'production', appVersion: '1.0.0' });

    await expect(ensureSession()).resolves.toEqual({ id: 'stored-user', isAnonymous: true });

    jest.mocked(getConfig).mockReturnValue({ appEnv: 'development', appVersion: '0.0.0' });
    setDevMember(false);
  });

  it('fails when sign-in fails', async () => {
    fakeSupabase({ signInError: new Error('offline') });

    await expect(ensureSession()).rejects.toThrow('offline');
  });

  describe('without a Supabase project', () => {
    beforeEach(() => {
      jest.mocked(getSupabase).mockReturnValue(null);
      ['auth.mockUserId', 'auth.mockLinked', 'auth.mockEmail', 'auth.mockMethods'].forEach(key =>
        storage.remove(key),
      );
    });

    it('runs a development build as one local anonymous account', async () => {
      const first = await ensureSession();
      const second = await ensureSession();

      expect(first).toEqual({
        id: expect.stringMatching(/^mock-[0-9a-f]{12}$/),
        isAnonymous: true,
      });
      expect(second).toEqual(first);
    });

    it('links Apple or Google to the same local account, for good', async () => {
      const anonymous = await ensureSession();

      await expect(linkWithProvider('apple')).resolves.toEqual({
        user: { id: anonymous.id, isAnonymous: false },
        isNewUser: true,
      });
      await expect(ensureSession()).resolves.toEqual({ id: anonymous.id, isAnonymous: false });
    });

    it('remembers the linked identities for the account section', async () => {
      await ensureSession();
      await expect(getAccountDetails()).resolves.toEqual({ email: null, methods: [] });

      await linkWithProvider('google');
      await linkWithProvider('apple');

      await expect(getAccountDetails()).resolves.toEqual({
        email: null,
        methods: ['apple', 'google'],
      });
    });

    it('signs out into a new empty anonymous account', async () => {
      const before = await ensureSession();
      await linkWithProvider('apple');

      const after = await signOut();

      expect(after).toEqual({ id: expect.stringMatching(/^mock-/), isAnonymous: true });
      expect(after.id).not.toBe(before.id);
      await expect(getAccountDetails()).resolves.toEqual({ email: null, methods: [] });
    });

    it('fails in a release build', async () => {
      jest.mocked(getConfig).mockReturnValueOnce({ appEnv: 'production', appVersion: '1.0.0' });

      await expect(ensureSession()).rejects.toThrow('not configured');
      jest.mocked(getConfig).mockReturnValueOnce({ appEnv: 'production', appVersion: '1.0.0' });
      await expect(linkWithProvider('google')).rejects.toThrow('not configured');
    });
  });
});

describe('Apple and Google with a Supabase project', () => {
  const authError = (code: string) => Object.assign(new Error(code), { code });

  const fakeIdentityAuth = ({
    isAnonymous = true,
    linkError,
  }: { isAnonymous?: boolean; linkError?: Error } = {}) => {
    const auth = {
      getSession: jest.fn().mockResolvedValue({
        data: { session: { user: { id: 'anon', is_anonymous: isAnonymous } } },
        error: null,
      }),
      linkIdentity: jest
        .fn()
        .mockResolvedValue(
          linkError
            ? { data: { user: null }, error: linkError }
            : { data: { user: { id: 'anon', is_anonymous: false } }, error: null },
        ),
      signInWithIdToken: jest.fn().mockResolvedValue({
        data: { user: { id: 'existing', is_anonymous: false } },
        error: null,
      }),
    };
    jest.mocked(getSupabase).mockReturnValue({ auth } as unknown as ReturnType<typeof getSupabase>);
    return auth;
  };

  beforeEach(() => {
    jest.mocked(nativeSignIn).mockResolvedValue({ type: 'token', idToken: 'id-token' });
  });

  it('links the identity to the anonymous account, so its data stays', async () => {
    const auth = fakeIdentityAuth();

    await expect(linkWithProvider('google')).resolves.toEqual({
      user: { id: 'anon', isAnonymous: false },
      isNewUser: true,
    });
    expect(nativeSignIn).toHaveBeenCalledWith('google');
    expect(auth.linkIdentity).toHaveBeenCalledWith({ provider: 'google', token: 'id-token' });
    expect(auth.signInWithIdToken).not.toHaveBeenCalled();
  });

  it('opens the account that already owns the identity', async () => {
    const auth = fakeIdentityAuth({ linkError: authError('identity_already_exists') });

    await expect(linkWithProvider('apple')).resolves.toEqual({
      user: { id: 'existing', isAnonymous: false },
      isNewUser: false,
    });
    expect(auth.signInWithIdToken).toHaveBeenCalledWith({ provider: 'apple', token: 'id-token' });
  });

  it('signs in straight away when the account is not anonymous', async () => {
    const auth = fakeIdentityAuth({ isAnonymous: false });

    await linkWithProvider('google');
    expect(auth.linkIdentity).not.toHaveBeenCalled();
    expect(auth.signInWithIdToken).toHaveBeenCalled();
  });

  it('reports a closed window as cancelled and fails on other errors', async () => {
    fakeIdentityAuth();
    jest.mocked(nativeSignIn).mockResolvedValueOnce({ type: 'cancelled' });
    await expect(linkWithProvider('apple')).rejects.toBeInstanceOf(AuthCancelledError);

    fakeIdentityAuth({ linkError: authError('provider_disabled') });
    await expect(linkWithProvider('google')).rejects.toThrow('provider_disabled');
  });
});
