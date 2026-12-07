import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { linkWithProvider } from '~/shared/api/auth';
import { keys } from '~/shared/api/keys';
import { useLinkProvider } from '~/shared/api/mutations/signIn';
import { useAuthStore } from '~/shared/store/auth';

jest.mock('~/shared/api/client', () => ({ getSupabase: () => null }));
jest.mock('~/shared/api/auth', () => ({
  ...jest.requireActual('~/shared/api/auth'),
  linkWithProvider: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({ setAnalyticsContext: jest.fn() }));

describe('useLinkProvider', () => {
  beforeEach(() => {
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
  });

  it('A4 · a linked sign-in makes I5 «Акаунт» read the account details again', async () => {
    jest
      .mocked(linkWithProvider)
      .mockResolvedValue({ user: { id: 'u1', isAnonymous: false }, isNewUser: true });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
    });
    queryClient.setQueryData(keys.account.detail('u1'), { email: null, methods: [] });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useLinkProvider(), { wrapper });

    await act(() => result.current.mutateAsync('google'));

    expect(useAuthStore.getState().user).toEqual({ id: 'u1', isAnonymous: false });
    expect(queryClient.getQueryState(keys.account.detail('u1'))?.isInvalidated).toBe(true);
  });
});
