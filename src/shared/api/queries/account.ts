import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '~/shared/store/auth';

import { getAccountDetails } from '~/shared/api/auth';
import { keys } from '~/shared/api/keys';

// I5 · «Акаунт»: email and linked sign-ins of the account the app runs as.
export const useAccountDetails = () => {
  const userId = useAuthStore(state => state.user?.id);
  return useQuery({
    queryKey: keys.account.detail(userId ?? ''),
    queryFn: getAccountDetails,
    enabled: userId !== undefined,
  });
};
