import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { getCommunitySettings } from '~/shared/api/people';
import { useNewRecipeVisibility } from '~/shared/hooks/useNewRecipeVisibility';
import { useAuthStore } from '~/shared/store/auth';

jest.mock('~/shared/api/people', () => ({
  ...jest.requireActual('~/shared/api/people'),
  getCommunitySettings: jest.fn(),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe('useNewRecipeVisibility', () => {
  beforeEach(() => {
    jest.mocked(getCommunitySettings).mockResolvedValue({
      notifyComments: true,
      notifyFriends: true,
      newRecipeVisibility: 'private',
    });
  });

  it('keeps a guest’s recipes private', async () => {
    useAuthStore.setState({ status: 'ready', user: { id: 'g1', isAnonymous: true } });

    const { result } = await renderHook(() => useNewRecipeVisibility(), { wrapper });

    expect(result.current).toBe('private');
    expect(getCommunitySettings).not.toHaveBeenCalled();
  });

  it('follows I5 «Нові рецепти бачать» for a signed-in author', async () => {
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });

    const { result } = await renderHook(() => useNewRecipeVisibility(), { wrapper });

    await waitFor(() => expect(result.current).toBe('private'));
  });
});
