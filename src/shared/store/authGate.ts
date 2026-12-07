import { create } from 'zustand';

// The public actions that ask a guest to sign in (docs/06-interactions/README.md, «Дії, для
// яких потрібен вхід»). Each one has its reason in i18n under `authGate.reasons`. They are added
// as the screens that offer them are built.
export type AuthGateAction =
  | 'comment_post'
  | 'like'
  | 'photo_post'
  | 'collection_share'
  | 'search_friends'
  | 'profile'
  | 'friend_request'
  | 'friend_invite';

interface AuthGateRequest {
  action: AuthGateAction;
  // The interrupted action, run once the guest has signed in.
  run: () => void;
}

interface AuthGateState {
  request: AuthGateRequest | null;
  open: (action: AuthGateAction, run: () => void) => void;
  close: () => void;
}

// Not persisted: an interrupted action does not survive a restart.
export const useAuthGateStore = create<AuthGateState>()(set => ({
  request: null,
  open: (action, run) => set({ request: { action, run } }),
  close: () => set({ request: null }),
}));
