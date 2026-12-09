import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SearchScreen } from '~/screens/SearchTab/Search';
import { FEATURES } from '~/shared/config/features';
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
  // Set by the tests of what waits for the community.
  let community: { restore: () => void } | undefined;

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
  afterEach(() => {
    community?.restore();
    community = undefined;
  });

  it('C1 · the «Не знаю, що хочу» banner opens C3', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('search-discover'));
    expect(track).toHaveBeenCalledWith('discover_wizard_opened', { source: 'search' });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover');
  });

  it('C1 · the start view offers recipes for the time of day; a card opens D1', async () => {
    await renderScreen();

    const block = await screen.findByTestId('search-today');
    expect(
      ['На сніданок', 'На обід', 'На вечерю'].some(title => screen.queryByText(title) !== null),
    ).toBe(true);
    const [first] = screen.getAllByTestId(/^search-today-(?!bookmark)/);
    expect(block).toBeTruthy();
    await fireEvent.press(first!);

    expect(track).toHaveBeenCalledWith(
      'search_today_tapped',
      expect.objectContaining({
        position: 0,
        meal: expect.stringMatching(/breakfast|lunch|dinner/),
      }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/recipe/[id]' }),
    );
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

    // «×» in the field with no chips: the start state is back.
    await fireEvent.press(screen.getByTestId('search-clear'));
    expect(track).toHaveBeenCalledWith('search_cleared');
    await fireEvent(screen.getByTestId('search-field'), 'blur');
    expect(screen.queryByTestId('search-results')).toBeNull();
    await fireEvent.press(screen.getByTestId('search-recents-clear'));
    expect(track).toHaveBeenCalledWith('search_recents_cleared', { count: 1 });
    expect(useSearchHistoryStore.getState().queries).toEqual([]);
  });

  it('C1 · the filter button next to the field opens C2; «Показати» shows results with chips', async () => {
    await renderScreen();
    expect(screen.queryByTestId('search-cancel')).toBeNull();
    await fireEvent.press(screen.getByTestId('search-filters'));
    expect(track).toHaveBeenCalledWith('filters_opened', { active_count: 0 });

    await fireEvent.press(await screen.findByTestId('filters-dish_type-breakfast'));
    await fireEvent.press(screen.getByTestId('filters-apply'));
    expect(track).toHaveBeenCalledWith('filters_applied', {
      active_count: 1,
      filters: ['dish_type'],
    });
    expect(track).not.toHaveBeenCalledWith('search_submitted', expect.anything());
    const chip = await screen.findByTestId('search-chip-dish_type-breakfast');
    expect(await screen.findByTestId('search-result-ref-banana-bread')).toBeTruthy();
    expect(screen.queryByTestId(`search-result-${BORSCHT}`)).toBeNull();

    await fireEvent.press(chip);
    expect(track).toHaveBeenCalledWith('filter_removed', {
      filter: 'dish_type',
      value: 'breakfast',
    });
    expect(screen.queryByTestId('search-chip-dish_type-breakfast')).toBeNull();
    // No chips and no words: the start state with «Не знаю, що хочу» is back.
    expect(screen.getByTestId('search-discover')).toBeTruthy();
    expect(screen.queryByTestId('search-results')).toBeNull();
  });

  it('C2 · «Скинути» starts the search over and closes the sheet', async () => {
    await renderScreen();
    await submit('салат');
    await screen.findByTestId('search-results');

    await fireEvent.press(screen.getByTestId('search-filters'));
    await fireEvent.press(await screen.findByTestId('filters-diet-vegan'));
    await fireEvent.press(screen.getByTestId('filters-reset'));

    expect(track).toHaveBeenCalledWith('filters_reset', { source: 'filters_sheet' });
    expect(screen.getByTestId('search-field').props.value).toBe('');
    expect(screen.getByTestId('search-discover')).toBeTruthy();
    expect(screen.queryByTestId('search-results')).toBeNull();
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

  it('C2 · the sheet has the quick categories: «до 20 хв» and the servings', async () => {
    await renderScreen();
    await submit('салат');
    await screen.findByTestId('search-results');

    await fireEvent.press(screen.getByTestId('search-filters'));
    await fireEvent.press(await screen.findByTestId('filters-time-20'));
    expect(track).toHaveBeenCalledWith('filter_toggled', {
      filter: 'time',
      value: '20',
      selected: true,
    });
    await fireEvent.press(screen.getByTestId('filters-servings-2'));
    expect(track).toHaveBeenCalledWith('filter_toggled', {
      filter: 'servings',
      value: '2',
      selected: true,
    });
    // One or none: a second tap takes it off.
    await fireEvent.press(screen.getByTestId('filters-servings-2'));
    expect(track).toHaveBeenCalledWith('filter_toggled', {
      filter: 'servings',
      value: '2',
      selected: false,
    });
    await fireEvent.press(screen.getByTestId('filters-servings-4'));

    await fireEvent.press(screen.getByTestId('filters-apply'));
    expect(track).toHaveBeenCalledWith('filters_applied', {
      active_count: 2,
      filters: ['time', 'servings'],
    });
    expect(await screen.findByTestId('search-chip-servings-4')).toBeTruthy();
    expect(screen.getByTestId('search-chip-time-20')).toBeTruthy();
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

  it('C2 · «Де шукати» has no «Друзі» without the community', async () => {
    await renderScreen();
    await submit('борщ');
    await screen.findByTestId('search-results');

    await fireEvent.press(screen.getByTestId('search-filters'));

    expect(await screen.findByTestId('filters-scope-book')).toBeTruthy();
    expect(screen.queryByTestId('filters-scope-friends')).toBeNull();
  });

  it('C2 · «Де шукати»: «Друзі» asks a guest to sign in; «Моя книга» works offline', async () => {
    community = jest.replaceProperty(FEATURES, 'community', true);
    useSavedRecipesStore.setState({ byId: { [BORSCHT]: 1 } });
    await renderScreen();
    await submit('борщ');
    await screen.findByTestId('search-results');
    expect(screen.queryByTestId('search-scope')).toBeNull();

    await fireEvent.press(screen.getByTestId('search-filters'));
    await fireEvent.press(await screen.findByTestId('filters-scope-friends'));
    expect(useAuthGateStore.getState().request?.action).toBe('search_friends');
    expect(track).not.toHaveBeenCalledWith('search_scope_changed', { scope: 'friends' });

    await act(() => useNetworkStore.setState({ isOnline: false }));
    await fireEvent.press(screen.getByTestId('filters-scope-book'));
    expect(track).not.toHaveBeenCalledWith('search_scope_changed', { scope: 'book' });
    await fireEvent.press(screen.getByTestId('filters-apply'));
    expect(track).toHaveBeenCalledWith('search_scope_changed', { scope: 'book' });
    expect(await screen.findByTestId('search-chip-scope-book')).toBeTruthy();

    await submit('борщ');
    expect(await screen.findByTestId(`search-result-${BORSCHT}`)).toBeTruthy();
    expect(track).not.toHaveBeenCalledWith('offline_action_blocked', { action: 'search' });

    // «×» on the place chip: back to «Усі».
    await fireEvent.press(screen.getByTestId('search-chip-scope-book'));
    expect(track).toHaveBeenCalledWith('search_scope_changed', { scope: 'all' });
    expect(screen.queryByTestId('search-chip-scope-book')).toBeNull();
  });

  it('J2 · offline, «Усі» does not send the query', async () => {
    useNetworkStore.setState({ isOnline: false });
    await renderScreen();
    await submit('борщ');

    expect(track).toHaveBeenCalledWith('offline_action_blocked', { action: 'search' });
    expect(screen.queryByTestId('search-results')).toBeNull();
  });
});
