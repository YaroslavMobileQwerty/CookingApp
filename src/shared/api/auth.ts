import type { SignInWithIdTokenCredentials } from '@supabase/supabase-js';

import { getConfig } from '~/shared/config/environment';
import { forgetNativeSignIn, nativeSignIn } from '~/shared/services/nativeSignIn';
import { storage } from '~/shared/services/storage';

import { getSupabase } from './client';
import { isDevMember, setDevMember } from './devMember';

export interface AuthUser {
  id: string;
  isAnonymous: boolean;
}

const MOCK_USER_ID_KEY = 'auth.mockUserId';
const MOCK_LINKED_KEY = 'auth.mockLinked';
const MOCK_EMAIL_KEY = 'auth.mockEmail';
const MOCK_METHODS_KEY = 'auth.mockMethods';
const MOCK_KEYS = [MOCK_USER_ID_KEY, MOCK_LINKED_KEY, MOCK_EMAIL_KEY, MOCK_METHODS_KEY];

const randomHex = (length: number) =>
  Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16)).join('');

// A development build without a Supabase project runs as a local anonymous account, so every
// screen behind the account can be built before the project exists. Created once, kept for good.
const mockSession = (): AuthUser => {
  const isAnonymous = storage.getBoolean(MOCK_LINKED_KEY) !== true;
  const stored = storage.getString(MOCK_USER_ID_KEY);
  if (stored) return { id: stored, isAnonymous };
  const created = `mock-${randomHex(12)}`;
  storage.set(MOCK_USER_ID_KEY, created);
  return { id: created, isAnonymous };
};

// The account the app runs as. On the very first launch there is none, and an anonymous one is
// created without any screen (docs/06-interactions/README.md, «Дії, для яких потрібен вхід»).
// A stored session is read from the device, so later launches need no network.
export const ensureSession = async (): Promise<AuthUser> => {
  const supabase = getSupabase();
  if (!supabase) {
    if (getConfig().appEnv === 'development') return mockSession();
    throw new Error('Supabase is not configured for this build');
  }

  const { data: stored, error: storedError } = await supabase.auth.getSession();
  if (storedError) throw storedError;
  const storedUser = stored.session?.user;
  if (storedUser) {
    // «Мок-профіль» of a development build shows the anonymous account as a signed-in person.
    return {
      id: storedUser.id,
      isAnonymous: (storedUser.is_anonymous ?? false) && !isDevMember(),
    };
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  if (!data.user) throw new Error('Anonymous sign-in returned no user');
  return { id: data.user.id, isAnonymous: true };
};

export type AuthMethod = 'apple' | 'google' | 'email';

export interface SignInResult {
  user: AuthUser;
  // False when the identity already had an account and the app switched to it.
  isNewUser: boolean;
}

// The user closed the Apple or Google window: not an error, the screen stays as it was.
export class AuthCancelledError extends Error {
  constructor() {
    super('Sign-in was cancelled');
    this.name = 'AuthCancelledError';
  }
}

// Mock sign-in for a development build without a Supabase project. Apple and Google always
// succeed; the email code is MOCK_EMAIL_CODE, any other code is wrong.
export const MOCK_EMAIL_CODE = '123456';
const MOCK_DELAY_MS = 600;

const isMock = (): boolean => !getSupabase() && getConfig().appEnv === 'development';

const mockDelay = () => new Promise(resolve => setTimeout(resolve, MOCK_DELAY_MS));

const AUTH_METHODS: readonly AuthMethod[] = ['apple', 'google', 'email'];

const mockMethods = (): AuthMethod[] => {
  const stored = storage.getString(MOCK_METHODS_KEY)?.split(',') ?? [];
  return AUTH_METHODS.filter(method => stored.includes(method));
};

const linkedMockUser = (method: AuthMethod, email?: string): SignInResult => {
  storage.set(MOCK_LINKED_KEY, true);
  const methods = mockMethods();
  if (!methods.includes(method)) storage.set(MOCK_METHODS_KEY, [...methods, method].join(','));
  if (email) storage.set(MOCK_EMAIL_KEY, email);
  return { user: mockSession(), isNewUser: true };
};

const requireSupabase = () => {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase is not configured for this build');
  return supabase;
};

// The Apple or Google identity already has its own account (the second device).
const IDENTITY_TAKEN_ERRORS = ['identity_already_exists', 'email_exists', 'user_already_exists'];

const toAuthUser = (user: { id: string; is_anonymous?: boolean }): AuthUser => ({
  id: user.id,
  isAnonymous: user.is_anonymous ?? false,
});

// Links Apple or Google to the anonymous account (docs/06-interactions/A-entry.md, A4): the book,
// purchases and tastes stay. When the identity already owns an account, the app opens that one
// instead, as the email code does.
export const linkWithProvider = async (method: 'apple' | 'google'): Promise<SignInResult> => {
  if (isMock()) {
    await mockDelay();
    return linkedMockUser(method);
  }
  const supabase = requireSupabase();
  const answer = await nativeSignIn(method);
  if (answer.type === 'cancelled') throw new AuthCancelledError();
  const credentials: SignInWithIdTokenCredentials = { provider: method, token: answer.idToken };

  const { data: current } = await supabase.auth.getSession();
  if (current.session?.user.is_anonymous) {
    const { data, error } = await supabase.auth.linkIdentity(credentials);
    if (!error && data.user) return { user: toAuthUser(data.user), isNewUser: true };
    if (!IDENTITY_TAKEN_ERRORS.includes(errorCode(error) ?? '')) throw error;
  }

  const { data, error } = await supabase.auth.signInWithIdToken(credentials);
  if (error) throw error;
  if (!data.user) throw new Error(`Sign-in with ${method} returned no user`);
  return { user: toAuthUser(data.user), isNewUser: false };
};

// How the code sent to an address is checked: `link` adds the address to the anonymous account,
// `switch` opens the account that already owns it.
type EmailCodeMode = 'link' | 'switch';
const pendingEmailCodes = new Map<string, EmailCodeMode>();

const normalizeEmail = (email: string) => email.trim().toLowerCase();

// Supabase answers a wrong or expired code with this one code.
const WRONG_CODE_ERROR = 'otp_expired';
const EMAIL_TAKEN_ERRORS = ['email_exists', 'user_already_exists'];

const errorCode = (error: unknown): string | undefined =>
  error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code
    : undefined;

// Sends the six-digit one-time code. The anonymous account gets the address added to it; when the
// address already has an account (the second device), the code signs in to that account instead.
export const sendEmailCode = async (email: string): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    return;
  }
  const supabase = requireSupabase();
  const address = normalizeEmail(email);
  const { data } = await supabase.auth.getSession();
  const isAnonymous = data.session?.user.is_anonymous ?? false;

  if (isAnonymous) {
    const { error } = await supabase.auth.updateUser({ email: address });
    if (!error) {
      pendingEmailCodes.set(address, 'link');
      return;
    }
    if (!EMAIL_TAKEN_ERRORS.includes(errorCode(error) ?? '')) throw error;
  }

  const { error } = await supabase.auth.signInWithOtp({
    email: address,
    options: { shouldCreateUser: false },
  });
  if (error) throw error;
  pendingEmailCodes.set(address, 'switch');
};

// Checks the code. `null` means the code was wrong.
export const verifyEmailCode = async (
  email: string,
  code: string,
): Promise<SignInResult | null> => {
  if (isMock()) {
    await mockDelay();
    return code === MOCK_EMAIL_CODE ? linkedMockUser('email', email) : null;
  }
  const supabase = requireSupabase();
  const address = normalizeEmail(email);
  const mode = pendingEmailCodes.get(address) ?? 'switch';
  const { data, error } = await supabase.auth.verifyOtp({
    email: address,
    token: code,
    type: mode === 'link' ? 'email_change' : 'email',
  });
  if (errorCode(error) === WRONG_CODE_ERROR) return null;
  if (error) throw error;
  if (!data.user) throw new Error('Code check returned no user');
  pendingEmailCodes.delete(address);
  return {
    user: { id: data.user.id, isAnonymous: data.user.is_anonymous ?? false },
    isNewUser: mode === 'link',
  };
};

// I5 · «Акаунт»: the email and the identities linked to the account. Read from the stored
// session, so it needs no network.
export interface AccountDetails {
  email: string | null;
  methods: AuthMethod[];
}

const isAuthMethod = (value: string): value is AuthMethod =>
  AUTH_METHODS.some(method => method === value);

export const getAccountDetails = async (): Promise<AccountDetails> => {
  const supabase = getSupabase();
  if (!supabase) {
    if (!isMock()) throw new Error('Supabase is not configured for this build');
    return { email: storage.getString(MOCK_EMAIL_KEY) ?? null, methods: mockMethods() };
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const user = data.session?.user;
  const providers = (user?.identities ?? []).map(identity => identity.provider);
  return {
    email: user?.email ?? null,
    methods: providers.filter(isAuthMethod),
  };
};

// I5 · «Вийти»: the account's session leaves the device and a new empty anonymous account takes
// its place, so the app keeps running as someone (docs/06-interactions/I-people.md).
export const signOut = async (): Promise<AuthUser> => {
  const supabase = getSupabase();
  if (!supabase) {
    if (!isMock()) throw new Error('Supabase is not configured for this build');
    MOCK_KEYS.forEach(key => storage.remove(key));
    return mockSession();
  }
  // «Мок-профіль» is only switched off: the anonymous account under it stays.
  if (isDevMember()) {
    setDevMember(false);
    return ensureSession();
  }
  // `local` ends the session on this device only and works offline.
  await forgetNativeSignIn();
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
  return ensureSession();
};
