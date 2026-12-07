import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '~/shared/store/auth';

import {
  linkWithProvider,
  sendEmailCode,
  type SignInResult,
  verifyEmailCode,
} from '~/shared/api/auth';
import { keys } from '~/shared/api/keys';

// The account id stays the same when an identity is linked, so the account details cached while
// it was anonymous (no email, no sign-ins) are read again.
const useApplyResult = () => {
  const queryClient = useQueryClient();
  return (result: SignInResult | null) => {
    if (!result) return;
    useAuthStore.getState().setUser(result.user);
    queryClient.invalidateQueries({ queryKey: keys.account.all });
  };
};

// A4 · Авторизація. Each hook links an identity to the anonymous account and updates the
// account the app runs as.
export const useLinkProvider = () => {
  const applyResult = useApplyResult();
  return useMutation({
    mutationFn: linkWithProvider,
    onSuccess: applyResult,
    retry: false,
  });
};

export const useSendEmailCode = () =>
  useMutation({
    mutationFn: (email: string) => sendEmailCode(email),
    retry: false,
  });

export const useVerifyEmailCode = () => {
  const applyResult = useApplyResult();
  return useMutation({
    mutationFn: ({ email, code }: { email: string; code: string }) => verifyEmailCode(email, code),
    onSuccess: applyResult,
    retry: false,
  });
};

// `error_code` of `auth_failed`: a short machine code, never the message text.
export const authErrorCode = (error: unknown): string => {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return 'unknown';
};
