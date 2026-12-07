import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { mockGenerate } from '~/domain/ai/mockGenerate';
import { GenerateScreen } from '~/screens/EditorScreens/Generate';
import { AiError, cancelGeneration, generateRecipe } from '~/shared/api/ai';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useDiscoverStore } from '~/shared/store/discover';
import { useDraftsStore } from '~/shared/store/drafts';
import { useGenerateStore } from '~/shared/store/generate';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useToastStore } from '~/shared/store/toast';
import { useSubscriptionStore } from '~/shared/store/subscription';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: { from?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
// A guest: new recipes stay private (`useNewRecipeVisibility` has its own test).
jest.mock('~/shared/hooks/useNewRecipeVisibility', () => ({
  useNewRecipeVisibility: () => 'private',
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/api/ai', () => {
  const actual = jest.requireActual('~/shared/api/ai');
  return { ...actual, generateRecipe: jest.fn(), cancelGeneration: jest.fn() };
});

const answer = () =>
  mockGenerate(
    { locale: 'uk', prompt: 'суп', chips: [], products: [] },
    { recipeId: 'r1', authorId: 'u1' },
  );

describe('GenerateScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  afterEach(flushDelayedWrites);

  beforeEach(() => {
    // A subscriber, so the free plan's limits stay out of these tests.
    useSubscriptionStore.setState({ activeUntil: Date.now() + 24 * 60 * 60 * 1000 });
    jest.clearAllMocks();
    mockParams = {};
    useDraftsStore.setState({ byId: {} });
    useGenerateStore.setState({ remaining: null });
    useToastStore.getState().hide();
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
  });

  it('E6 · «Згенерувати» waits for text or products; an example fills the field', async () => {
    await render(<GenerateScreen />);

    expect(screen.getByTestId('generate-submit')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('generate-example-0'));

    expect(screen.getByTestId('generate-prompt').props.value).toBe('щось швидке з куркою');
    expect(track).toHaveBeenCalledWith('generate_example_tapped', { position: 0 });
    expect(screen.getByTestId('generate-submit')).toBeEnabled();
  });

  it('E6 · chips and «Врахувати мої смаки» are tracked; one servings chip at a time', async () => {
    await render(<GenerateScreen />);

    await fireEvent.press(screen.getByTestId('generate-chip-forOne'));
    await fireEvent.press(screen.getByTestId('generate-chip-forFour'));
    await fireEvent(screen.getByTestId('generate-tastes'), 'onToggle', false);

    expect(useGenerateStore.getState().chips).toEqual(['forFour']);
    expect(track).toHaveBeenCalledWith('generate_chip_toggled', {
      chip: 'forFour',
      selected: true,
    });
    expect(track).toHaveBeenCalledWith('generate_tastes_toggled', { enabled: false });
  });

  it('E6 · products come from C5 and «×» takes one out of the request', async () => {
    mockParams = { from: 'discover' };
    useDiscoverStore.setState({ products: ['potato', 'egg'] });
    await render(<GenerateScreen />);

    expect(screen.getByText('Картопля')).toBeTruthy();
    expect(screen.getByTestId('generate-submit')).toBeEnabled();
    await fireEvent.press(screen.getByTestId('generate-product-remove-p:potato'));

    expect(screen.queryByText('Картопля')).toBeNull();
    expect(useGenerateStore.getState().products.map(item => item.key)).toEqual(['p:egg']);
  });

  it('E6 · success makes a draft and opens E7 with the counter updated', async () => {
    jest.mocked(generateRecipe).mockResolvedValue({ result: answer(), remaining: 41 });
    await render(<GenerateScreen />);
    await fireEvent.changeText(screen.getByTestId('generate-prompt'), 'суп');

    await fireEvent.press(screen.getByTestId('generate-submit'));

    expect(track).toHaveBeenCalledWith('generate_submitted', {
      prompt_length: 3,
      chips_count: 0,
      products_count: 0,
      use_tastes: true,
    });
    const [draft] = Object.values(useDraftsStore.getState().byId);
    expect(draft).toMatchObject({ method: 'ai', review: { source: 'ai' } });
    expect(track).toHaveBeenCalledWith(
      'generate_succeeded',
      expect.objectContaining({ steps_count: 3 }),
    );
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/review/[draftId]',
      params: { draftId: draft?.id },
    });
    expect(useGenerateStore.getState().remaining).toBe(41);
  });

  it('E6 · «Скасувати» returns to the form with the text kept', async () => {
    jest.mocked(generateRecipe).mockReturnValue(new Promise(() => undefined));
    await render(<GenerateScreen />);
    await fireEvent.changeText(screen.getByTestId('generate-prompt'), 'суп');
    await fireEvent.press(screen.getByTestId('generate-submit'));

    expect(screen.getByTestId('generate-waiting')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('generate-cancel'));

    expect(track).toHaveBeenCalledWith('generate_cancelled');
    expect(screen.getByTestId('generate-prompt').props.value).toBe('суп');
    // «спроба не списується»: the same request id goes back to the server.
    const sent = jest.mocked(generateRecipe).mock.calls[0]?.[1]?.requestId;
    expect(sent).toEqual(expect.any(String));
    expect(cancelGeneration).toHaveBeenCalledWith(sent);
  });

  it('E6 · a failure shows a toast with «Спробувати ще»; the text stays', async () => {
    jest.mocked(generateRecipe).mockRejectedValue(new AiError('offline'));
    await render(<GenerateScreen />);
    await fireEvent.changeText(screen.getByTestId('generate-prompt'), 'суп');

    await fireEvent.press(screen.getByTestId('generate-submit'));

    expect(track).toHaveBeenCalledWith('generate_failed', { reason: 'offline' });
    expect(useToastStore.getState()).toMatchObject({
      message: 'Не вдалося згенерувати рецепт',
      action: { label: 'Спробувати ще' },
    });
    expect(screen.getByTestId('generate-prompt').props.value).toBe('суп');
  });

  it('E6 · without a subscription opens J1; at the limit shows the toast', async () => {
    jest.mocked(generateRecipe).mockRejectedValueOnce(new AiError('subscription_required'));
    await render(<GenerateScreen />);
    await fireEvent.changeText(screen.getByTestId('generate-prompt'), 'суп');
    await fireEvent.press(screen.getByTestId('generate-submit'));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'ai_feature' },
    });

    jest.mocked(generateRecipe).mockRejectedValueOnce(new AiError('limit_reached', 50));
    await fireEvent.press(screen.getByTestId('generate-submit'));

    expect(track).toHaveBeenCalledWith('generate_limit_reached');
    expect(screen.getByText('Залишилось: 0')).toBeTruthy();
    await act(async () => undefined);
  });

  it('E6 · «Згенерувати ще раз» keeps the last request', async () => {
    useGenerateStore.setState({ prompt: 'борщ', chips: ['quick'] });
    mockParams = { from: 'review' };
    await render(<GenerateScreen />);

    expect(screen.getByTestId('generate-prompt').props.value).toBe('борщ');
    expect(useGenerateStore.getState().chips).toEqual(['quick']);
  });
});
