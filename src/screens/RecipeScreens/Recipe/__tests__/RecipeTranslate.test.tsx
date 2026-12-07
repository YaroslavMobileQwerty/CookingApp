import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { copyTranslation } from '~/domain/recipe/translation';
import type { Recipe } from '~/domain/recipe/types';
import { RecipeScreen } from '~/screens/RecipeScreens/Recipe';
import { AiError, translateRecipe } from '~/shared/api/ai';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useToastStore } from '~/shared/store/toast';
import { translationKey, useTranslationsStore } from '~/shared/store/translations';
import { useSubscriptionStore } from '~/shared/store/subscription';

const OMELETTE = 'ref-spinach-omelette';
const MINE = 'own-english-omelette';

const mockRouter = {
  back: jest.fn(),
  push: jest.fn(),
  navigate: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(() => true),
};
let mockParams: Record<string, string> = { id: MINE };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/services/haptics', () => ({
  feedback: jest.fn(),
  startAlarmVibration: jest.fn(),
  stopAlarmVibration: jest.fn(),
  reminderVibration: jest.fn(),
}));
jest.mock('~/shared/api/ai', () => {
  const actual = jest.requireActual('~/shared/api/ai');
  return { ...actual, translateRecipe: jest.fn() };
});

let english: Recipe;

const renderScreen = async () => {
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } })}
    >
      <RecipeScreen />
    </QueryClientProvider>,
  );
  await screen.findByTestId('recipe-title');
};

describe('RecipeScreen · «Перекласти»', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
    const recipe = await getRecipe(OMELETTE, 'uk');
    if (!recipe) throw new Error('No reference omelette');
    english = { ...recipe, id: MINE, authorId: 'local', locale: 'en', title: 'Spinach omelette' };
  });

  beforeEach(() => {
    // A subscriber, so the free plan's limits stay out of these tests.
    useSubscriptionStore.setState({ activeUntil: Date.now() + 24 * 60 * 60 * 1000 });
    jest.clearAllMocks();
    mockParams = { id: MINE };
    useOwnRecipesStore.setState({ byId: { [MINE]: english }, addedAt: { [MINE]: 1 } });
    useNotebookStore.setState({ byRecipe: {} });
    useTranslationsStore.setState({ byKey: {} });
    useToastStore.getState().hide();
  });

  afterEach(flushDelayedWrites);

  it('D1 · translates once, keeps the translation, and «Показати оригінал» brings the author’s words', async () => {
    jest.mocked(translateRecipe).mockResolvedValue({
      translation: { ...copyTranslation(english, 'uk'), title: 'Омлет зі шпинатом' },
      remaining: 40,
    });
    await renderScreen();

    expect(screen.getByTestId('recipe-title')).toHaveTextContent('Spinach omelette');
    await fireEvent.press(screen.getByText('Перекласти'));

    expect(translateRecipe).toHaveBeenCalledWith({ recipe: english, target: 'uk' });
    expect(screen.getByTestId('recipe-title')).toHaveTextContent('Омлет зі шпинатом');
    expect(track).toHaveBeenCalledWith('recipe_translated', { recipe_id: MINE });
    expect(useTranslationsStore.getState().byKey[translationKey(MINE, 'uk')]).toBeDefined();

    await fireEvent.press(screen.getByText('Показати оригінал'));
    expect(screen.getByTestId('recipe-title')).toHaveTextContent('Spinach omelette');
    expect(track).toHaveBeenCalledWith('recipe_original_shown', { recipe_id: MINE });

    // The saved translation comes back without a new request.
    await fireEvent.press(screen.getByText('Перекласти'));
    expect(translateRecipe).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('recipe-title')).toHaveTextContent('Омлет зі шпинатом');
  });

  it('D1 · without a subscription opens J1 and the recipe stays in the original', async () => {
    jest.mocked(translateRecipe).mockRejectedValue(new AiError('subscription_required'));
    await renderScreen();

    await fireEvent.press(screen.getByText('Перекласти'));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'ai_feature' },
    });
    expect(screen.getByTestId('recipe-title')).toHaveTextContent('Spinach omelette');
  });

  it('J1 · a subscriber at the daily limit gets the toast', async () => {
    jest.mocked(translateRecipe).mockRejectedValue(new AiError('limit_reached', 50));
    await renderScreen();

    await fireEvent.press(screen.getByText('Перекласти'));

    expect(track).toHaveBeenCalledWith('ai_limit_reached');
    expect(useToastStore.getState().message).toBe('Ліміт на сьогодні вичерпано, оновиться завтра');
  });

  it('D1 · recipes of the base and recipes in the app language have no button', async () => {
    mockParams = { id: OMELETTE };
    await renderScreen();
    expect(screen.queryByTestId('recipe-translate')).toBeNull();
  });
});
