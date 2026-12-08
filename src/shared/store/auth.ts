import { create } from 'zustand';

import { type AuthUser, ensureSession } from '~/shared/api/auth';
import { setDevMember } from '~/shared/api/devMember';
import { resetPeopleMock } from '~/shared/api/peopleMock';
import { queryClient } from '~/shared/api/queryClient';
import { setAnalyticsContext } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';

type AuthStatus = 'idle' | 'loading' | 'ready' | 'failed';

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  // Finds the stored account or creates the anonymous one. Safe to call again: a failed first
  // launch (no network) tries again the next time the app comes to the foreground.
  start: () => Promise<void>;
  // A sign-in on A4 linked an identity to the account, or switched to the identity's account.
  setUser: (user: AuthUser) => void; // Development only: turns «мок-профіль» on or off and reads the account again.
  setMockProfile: (isOn: boolean) => Promise<void>;
}

// Not persisted: the session itself is stored by the Supabase client, this is its reflection.
export const useAuthStore = create<AuthState>()((set, get) => ({
  status: 'idle',
  user: null,
  start: async () => {
    if (get().status === 'loading' || get().status === 'ready') return;
    set({ status: 'loading' });
    try {
      const user = await ensureSession();
      set({ status: 'ready', user });
      setAnalyticsContext({ isGuest: user.isAnonymous });
    } catch (error) {
      set({ status: 'failed' });
      reportError(error, 'auth.start');
    }
  },
  setUser: user => {
    set({ status: 'ready', user });
    setAnalyticsContext({ isGuest: user.isAnonymous });
  },
  setMockProfile: async isOn => {
    setDevMember(isOn);
    resetPeopleMock();
    get().setUser(await ensureSession());
    // Profiles, friends and comments now come from the other source.
    await queryClient.invalidateQueries();
  },
}));
