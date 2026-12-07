import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SearchScreen } from '~/screens/SearchTab/Search';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useNetworkStore } from '~/shared/store/network';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSearchHistoryStore } from '~/shared/store/searchHistory';
import { useSyncQueueStore } from '~/shared/store/syncQueue';

const BORSCHT = 'ref-borscht';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  navigate: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const renderScreen = async () => {
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
    >
      <SearchScreen />
    </QueryClientProvider>,
  );
};

const submit = async (query: string) => {
  const field = screen.getByTestId('search-field');
  await fireEvent(field, 'focus');
  await fireEvent.changeText(field, query);
  await fireEvent(field, 'submitEditing');
};

describe('SearchScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
    useSavedRecipesStore.setState({ byId: {} });
    useSearchHistoryStore.setState({ queries: [] });
    useSyncQueueStore.setState({ entries: [] });
    useAuthGateStore.setState({ request: null });
    useNetworkStore.setState({ isOnline: true });
  });

  afterEach(flushDelayedWrites);

  it('C1 · the «Не знаю, що хочу» banner opens C3', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('search-discover'));
    expect(track).toHaveBeenCalledWith('discover_wizard_opened', { source: 'search' });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover');
  });

  it('C1 · «Пошук» shows the results and remembers the query', async () => {
    await renderScreen();
    await submit('борщ');

    expect(await screen.findByTestId(`search-result-${BORSCHT}`)).toBeTruthy();
    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('search_submitted', {
        query_length: 4,
        scope: 'all',
        filters_count: 0,
        results_count: 1,
      }),
    );
    expect(track).toHaveBeenCalledWith('search_focused');
    expect(useSearchHistoryStore.getState().queries).toEqual(['борщ']);

    await fireEvent.press(screen.getByTestId(`search-result-${BORSCHT}`));
    expect(track).toHaveBeenCalledWith('search_result_tapped', {
      recipe_id: BORSCHT,
      position: 0,
      query_length: 4,
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: BORSCHT },
    });
  });

  it('C1 · a suggestion after the pause replaces the query and sends it', async () => {
    await renderScreen();
    const field = screen.getByTestId('search-field');
    await fireEvent(field, 'focus');
    await fireEvent.changeText(field, 'борщ');

    const suggestion = await screen.findByTestId('search-suggestion-0');
    expect(suggestion).toHaveTextContent('Борщ український');
    await fireEvent.press(suggestion);

    expect(track).toHaveBeenCalledWith('search_suggestion_tapped', { position: 0, kind: 'recipe' });
    expect(await screen.findByTestId(`search-result-${BORSCHT}`)).toBeTruthy();
  });

  it('C1 · recent queries: send again, remove one, clear all', async () => {
    useSearchHistoryStore.setState({ queries: ['борщ', 'млинці'] });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('search-recent-remove-1'));
    expect(track).toHaveBeenCalledWith('search_recent_removed', { position: 1 });
    expect(useSearchHistoryStore.getState().queries).toEqual(['борщ']);

    await fireEvent.press(screen.getByTestId('search-recent-0'));
    expect(track).toHaveBeenCalledWith('search_recent_tapped', { position: 0 });
    expect(await screen.findByTestId(`search-result-${BORSCHT}`)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('search-cancel'));
    expect(track).toHaveBeenCalledWith('search_cancelled');
    await fireEvent.press(screen.getByTestId('search-recents-clear'));
    expect(track).toHaveBeenCalledWith('search_recents_cleared', { count: 1 });
    expect(useSearchHistoryStore.getState().queries).toEqual([]);
  });

  it('C1 · a quick category shows results with its chip; «×» takes it off', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('search-category-breakfast'));

    expect(track).toHaveBeenCalledWith('search_category_tapped', { category: 'breakfast' });
    const chip = await screen.findByTestId('search-chip-dish_type-breakfast');
    expect(await screen.findByTestId('search-result-ref-banana-bread')).toBeTruthy();
    expect(screen.queryByTestId(`search-result-${BORSCHT}`)).toBeNull();

    await fireEvent.press(chip);
    expect(track).toHaveBeenCalledWith('filter_removed', {
      filter: 'dish_type',
      value: 'breakfast',
    });
    expect(screen.queryByTestId('search-chip-dish_type-breakfast')).toBeNull();
  });

  it('C2 · filters change only with «Показати»', async () => {
    await renderScreen();
    await submit('салат');
    await screen.findByTestId('search-results');

    await fireEvent.press(screen.getByTestId('search-filters'));
    expect(track).toHaveBeenCalledWith('filters_opened', { active_count: 0 });
    await fireEvent.press(await screen.findByTestId('filters-diet-vegan'));
    expect(track).toHaveBeenCalledWith('filter_toggled', {
      filter: 'diet',
      value: 'vegan',
      selected: true,
    });
    expect(screen.queryByTestId('search-chip-diet-vegan')).toBeNull();

    await fireEvent.press(screen.getByTestId('filters-apply'));
    expect(track).toHaveBeenCalledWith('filters_applied', { active_count: 1, filters: ['diet'] });
    expect(await screen.findByTestId('search-chip-diet-vegan')).toBeTruthy();
  });

  it('C1 · nothing found: «Скинути фільтри» and «Згенерувати рецепт» with the query', async () => {
    await renderScreen();
    await submit('ананасовий торт');

    expect(await screen.findByTestId('search-empty')).toBeTruthy();
    await fireEvent.press(screen.getByText('Згенерувати рецепт'));
    expect(track).toHaveBeenCalledWith('recipe_generate_opened', { source: 'search_empty' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/generate',
      params: { from: 'search', query: 'ананасовий торт' },
    });
  });

  it('README · the bookmark saves the recipe from the results', async () => {
    await renderScreen();
    await submit('борщ');

    await fireEvent.press(await screen.findByTestId(`search-bookmark-${BORSCHT}`));

    expect(useSavedRecipesStore.getState().byId[BORSCHT]).toBeDefined();
    expect(track).toHaveBeenCalledWith('recipe_saved', { recipe_id: BORSCHT, source: 'search' });

    await fireEvent.press(screen.getByTestId(`search-bookmark-${BORSCHT}`));
    expect(useSavedRecipesStore.getState().byId[BORSCHT]).toBeUndefined();
    expect(track).toHaveBeenCalledWith('recipe_unsaved', { recipe_id: BORSCHT, source: 'search' });
  });

  it('C1 · «Друзі» asks a guest to sign in; «Моя книга» works offline', async () => {
    useSavedRecipesStore.setState({ byId: { [BORSCHT]: 1 } });
    await renderScreen();
    await submit('борщ');
    await screen.findByTestId('search-results');

    await fireEvent.press(screen.getByText('Друзі'));
    expect(useAuthGateStore.getState().request?.action).toBe('search_friends');
    expect(track).not.toHaveBeenCalledWith('search_scope_changed', { scope: 'friends' });

    await act(() => useNetworkStore.setState({ isOnline: false }));
    await fireEvent.press(screen.getByText('Моя книга'));
    expect(track).toHaveBeenCalledWith('search_scope_changed', { scope: 'book' });
    await submit('борщ');
    expect(await screen.findByTestId(`search-result-${BORSCHT}`)).toBeTruthy();
    expect(track).not.toHaveBeenCalledWith('offline_action_blocked', { action: 'search' });
  });

  it('J2 · offline, «Усі» does not send the query', async () => {
    useNetworkStore.setState({ isOnline: false });
    await renderScreen();
    await submit('борщ');

    expect(track).toHaveBeenCalledWith('offline_action_blocked', { action: 'search' });
    expect(screen.queryByTestId('search-results')).toBeNull();
  });
});
