import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { CookingHistoryScreen } from '~/screens/BookTab/CookingHistory';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { type HistoryEntry, useHistoryStore } from '~/shared/store/history';
import { useNotesStore } from '~/shared/store/notes';
import { useServingsStore } from '~/shared/store/servings';
import { useToastStore } from '~/shared/store/toast';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const MIN = 60_000;
const day = Date.UTC(2026, 11, 5, 18, 0);

const entry = (id: string, recipeId: string, title: string, cookedAt: number): HistoryEntry => ({
  id,
  sessionId: id,
  recipeId,
  title,
  servings: 3,
  cookedAt,
  elapsedSec: 40 * 60,
});

const newest = entry('s2:pasta', 'pasta', 'Паста', day + 120 * MIN);
const older = entry('s1:soup', 'soup', 'Борщ', day);

const renderScreen = async () => {
  await render(
    <GestureHandlerRootView>
      <CookingHistoryScreen />
    </GestureHandlerRootView>,
  );
};

// H3 · Історія готувань.
describe('CookingHistoryScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useHistoryStore.setState({ entries: [newest, older] });
    useNotesStore.setState({
      byRecipe: { pasta: [{ text: 'менше солі', at: newest.cookedAt - 10 * MIN }] },
    });
    useServingsStore.setState({ byRecipe: {} });
  });

  it('shows the empty state without a button', async () => {
    useHistoryStore.setState({ entries: [] });
    await renderScreen();

    expect(screen.getByTestId('history-empty')).toBeTruthy();
    expect(screen.getByText(i18n.t('book.historyScreen.emptyTitle'))).toBeTruthy();
    // Only the back button.
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('lists entries newest first', async () => {
    await renderScreen();

    const titles = screen.getAllByTestId(/^history-title-/).map(node => node.props.testID);
    expect(titles).toEqual(['history-title-s2:pasta', 'history-title-s1:soup']);
  });

  it('«Запис · Тап» expands with notes, time and servings; a second tap folds it', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('history-entry-s2:pasta'));
    expect(track).toHaveBeenCalledWith('history_entry_opened', { recipe_id: 'pasta' });
    expect(screen.getByTestId('history-details-s2:pasta')).toBeTruthy();
    expect(screen.getByText('менше солі')).toBeTruthy();
    expect(screen.getByText(i18n.t('book.historyScreen.servings', { count: 3 }))).toBeTruthy();

    jest.mocked(track).mockClear();
    await fireEvent.press(screen.getByTestId('history-entry-s2:pasta'));
    expect(screen.queryByTestId('history-details-s2:pasta')).toBeNull();
    expect(track).not.toHaveBeenCalled();
  });

  it('«Назва рецепта» opens D1', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('history-title-s1:soup'));

    expect(track).toHaveBeenCalledWith('book_recipe_tapped', {
      recipe_id: 'soup',
      section: 'history',
      position: 1,
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'soup' },
    });
  });

  it('«Приготувати знову» opens F1 with the same servings', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('history-entry-s2:pasta'));
    await fireEvent.press(screen.getByTestId('history-cook-again-s2:pasta'));

    expect(useServingsStore.getState().byRecipe.pasta).toBe(3);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/cook/prep/[recipeId]',
      params: { recipeId: 'pasta', source: 'history' },
    });
  });

  it('a swipe deletes the entry; «Скасувати» puts it back in its place', async () => {
    await renderScreen();

    await fireEvent(screen.getByTestId('history-swipe-s2:pasta-content'), 'accessibilityAction', {
      nativeEvent: { actionName: 'delete' },
    });

    expect(useHistoryStore.getState().entries.map(item => item.id)).toEqual(['s1:soup']);
    expect(track).toHaveBeenCalledWith('history_entry_deleted', { recipe_id: 'pasta' });
    expect(useToastStore.getState().message).toBe(i18n.t('book.historyScreen.deleted'));

    await act(() => useToastStore.getState().action?.onPress());
    expect(useHistoryStore.getState().entries.map(item => item.id)).toEqual([
      's2:pasta',
      's1:soup',
    ]);
  });

  it('the back button reports nav_back_tapped', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('history-back'));

    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'H3', method: 'button' });
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
