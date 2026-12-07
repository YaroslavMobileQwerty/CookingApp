import { useCallback } from 'react';

import { useAuthStore } from '~/shared/store/auth';
import { type AuthGateAction, useAuthGateStore } from '~/shared/store/authGate';

// For every public action: a signed-in person goes straight on, a guest gets the A4 sheet and the
// action runs after signing in (docs/06-interactions/README.md, «Дії, для яких потрібен вхід»).
//   const requireAccount = useAuthGate();
//   requireAccount('comment_post', () => postComment(text));
export const useAuthGate = () => {
  const open = useAuthGateStore(state => state.open);
  return useCallback(
    (action: AuthGateAction, run: () => void) => {
      const user = useAuthStore.getState().user;
      if (user && !user.isAnonymous) {
        run();
        return;
      }
      open(action, run);
    },
    [open],
  );
};
