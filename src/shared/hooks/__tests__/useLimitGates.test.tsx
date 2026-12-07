import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { usePaywallGateStore } from '~/shared/store/paywallGate';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSubscriptionStore } from '~/shared/store/subscription';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const DAY_MS = 24 * 60 * 60 * 1000;

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

const savedRecipes = (count: number) =>
  Object.fromEntries(Array.from({ length: count }, (_, index) => [`saved-${index}`, 1]));

describe('useLimitGates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSubscriptionStore.setState({ activeUntil: null, countedSessions: [], shownOnce: [] });
    usePaywallGateStore.setState({ request: null });
    useOwnRecipesStore.setState({ byId: {} });
    useSavedRecipesStore.setState({ byId: {} });
  });

  it('J1 · runs the action within the free limits', async () => {
    const { result } = await renderHook(() => useLimitGates(), { wrapper });
    const run = jest.fn();

    await act(async () => {
      result.current.guardCooking(run);
      result.current.guardBook(run);
    });

    expect(run).toHaveBeenCalledTimes(2);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('J1 · past a limit opens J1 with the trigger and keeps the action for after a purchase', async () => {
    useSubscriptionStore.setState({ countedSessions: ['s1', 's2'] });
    const { result } = await renderHook(() => useLimitGates(), { wrapper });
    const run = jest.fn();

    await act(async () => result.current.guardCooking(run));

    expect(run).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'cooking_limit' },
    });
    usePaywallGateStore.getState().take()?.();
    expect(run).toHaveBeenCalled();
  });

  it('J1 · the eleventh recipe opens J1; a subscriber goes straight on', async () => {
    useSavedRecipesStore.setState({ byId: savedRecipes(10) });
    const { result } = await renderHook(() => useLimitGates(), { wrapper });
    const run = jest.fn();

    await act(async () => result.current.guardBook(run));
    expect(run).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'book_limit' },
    });

    useSubscriptionStore.setState({ activeUntil: Date.now() + DAY_MS });
    await act(async () => result.current.guardBook(run));
    expect(run).toHaveBeenCalledTimes(1);
  });
});
