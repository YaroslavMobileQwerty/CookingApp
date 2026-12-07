import { useMutation, useQueryClient } from '@tanstack/react-query';

import { forgetDevicePush } from '~/shared/services/push';
import { useAuthStore } from '~/shared/store/auth';
import { usePreferencesStore } from '~/shared/store/preferences';

import { signOut } from '~/shared/api/auth';

// I5 · «Вийти»: the app goes on as a new empty anonymous account. Its answers start over and
// nothing cached for the old account stays; its pushes stop reaching this device.
export const useSignOut = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await forgetDevicePush();
      return signOut();
    },
    onSuccess: user => {
      queryClient.removeQueries();
      usePreferencesStore.getState().resetForNewAccount();
      useAuthStore.getState().setUser(user);
    },
    retry: false,
  });
};
