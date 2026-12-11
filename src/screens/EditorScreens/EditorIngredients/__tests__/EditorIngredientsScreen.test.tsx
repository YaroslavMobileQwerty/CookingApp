import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { emptyDraft, emptyIngredient, type RecipeDraft } from '~/domain/recipe/draft';
import { EditorIngredientsScreen } from '~/screens/EditorScreens/EditorIngredients';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDraftsStore } from '~/shared/store/drafts';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useToastStore } from '~/shared/store/toast';

const mockRouter = { push: jest.fn(), back: jest.fn(), dismiss: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ id: 'd1' }),
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const BASE: RecipeDraft = {
  ...emptyDraft({ id: 'd1', method: 'manual', now: 1, visibility: 'public', locale: 'uk' }),
  title: 'Сирники',
  step: 'ingredients',
};
const FLOUR = { ...emptyIngredient('i1', 'g'), name: 'Борошно', amount: 100 };

const renderScreen = () =>
  render(
    <GestureHandlerRootView>
      <EditorIngredientsScreen />
    </GestureHandlerRootView>,
  );

const draft = () => useDraftsStore.getState().byId.d1;

describe('EditorIngredientsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  // The draft is written to the device a second after a change; tests write it at once.
  afterEach(flushDelayedWrites);

  beforeEach(() => {
    jest.clearAllMocks();
    useDraftsStore.setState({ byId: { d1: { ...BASE, ingredients: [FLOUR] } } });
    useToastStore.setState({ message: null, action: null });
  });

  it('E3 · «+ Інгредієнт» adds an empty row at the end', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('ingredient-add'));

    expect(draft()?.ingredients).toHaveLength(2);
    expect(track).toHaveBeenCalledWith('editor_ingredient_added', { method: 'manual' });
  });

  it('E3 · a catalogue suggestion under the name links the product', async () => {
    await renderScreen();

    expect(screen.queryByTestId('ingredient-suggestions-i1')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('ingredient-name-i1'), 'смета');
    await fireEvent.press(screen.getByTestId('ingredient-suggestions-i1-sour-cream'));

    expect(draft()?.ingredients[0]).toMatchObject({ name: 'Сметана', productId: 'sour-cream' });
    expect(track).toHaveBeenCalledWith('editor_ingredient_matched', { product_id: 'sour-cream' });
    expect(screen.queryByTestId('ingredient-suggestions-i1')).toBeNull();
  });

  it("E3 · a suggestion sets the product's typical unit and keeps the amount", async () => {
    await renderScreen();

    await fireEvent.changeText(screen.getByTestId('ingredient-name-i1'), 'яйц');
    await fireEvent.press(screen.getByTestId('ingredient-suggestions-i1-egg'));

    expect(draft()?.ingredients[0]).toMatchObject({
      name: 'Яйця',
      productId: 'egg',
      unit: 'pcs',
      amount: 100,
    });
  });

  it("E3 · a name typed by hand stays the author's own, without a product", async () => {
    useDraftsStore.setState({
      byId: { d1: { ...BASE, ingredients: [{ ...FLOUR, productId: 'flour' }] } },
    });
    await renderScreen();

    await fireEvent.changeText(screen.getByTestId('ingredient-name-i1'), 'Борошно з кропиви');

    expect(draft()?.ingredients[0]?.name).toBe('Борошно з кропиви');
    expect(draft()?.ingredients[0]?.productId).toBeUndefined();
    expect(track).not.toHaveBeenCalledWith('editor_ingredient_matched', expect.anything());
  });

  it('E3 · the amount takes «1/2», and «за смаком» clears it', async () => {
    await renderScreen();

    await fireEvent.changeText(screen.getByTestId('ingredient-amount-i1'), '1/2');
    expect(draft()?.ingredients[0]?.amount).toBe(0.5);

    await fireEvent.press(screen.getByTestId('ingredient-unit-i1'));
    await fireEvent.press(screen.getByTestId('unit-toTaste'));

    expect(draft()?.ingredients[0]).toMatchObject({ unit: 'toTaste', amount: null });
    expect(screen.queryByTestId('ingredient-amount-i1')).toBeNull();
  });

  it('E3 · «Вставити списком» in the hint above the rows reads the lines, marks the unread one and adds the rest', async () => {
    useDraftsStore.setState({ byId: { d1: BASE } });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('ingredient-paste-hint-open'));
    expect(track).toHaveBeenCalledWith('editor_paste_opened');
    await fireEvent.changeText(screen.getByTestId('paste-text'), 'Борошно 200 г\nЯйця 2 шт\n???');
    await fireEvent.press(screen.getByTestId('paste-parse'));

    expect(track).toHaveBeenCalledWith('editor_ingredients_pasted', {
      lines_count: 3,
      parsed_count: 2,
    });
    expect(screen.getByText('Не вдалося прочитати: ???')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('paste-add'));

    expect(draft()?.ingredients.map(ingredient => ingredient.name)).toEqual(['Борошно', 'Яйця']);
    expect(track).toHaveBeenCalledWith('editor_ingredient_added', { method: 'paste' });
  });

  it('E3 · «Розібрати» takes spoken units and names alone, and greys a heading', async () => {
    useDraftsStore.setState({ byId: { d1: BASE } });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('ingredient-paste-hint-open'));
    await fireEvent.changeText(
      screen.getByTestId('paste-text'),
      'Салат 200 грам\nТомат\n\nЗаправка:\n1 столова ложка олії',
    );
    await fireEvent.press(screen.getByTestId('paste-parse'));

    expect(track).toHaveBeenCalledWith('editor_ingredients_pasted', {
      lines_count: 3,
      parsed_count: 3,
    });
    expect(screen.queryByText(/Не вдалося прочитати/)).toBeNull();
    expect(screen.getByText('Заправка:')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('paste-add'));

    expect(draft()?.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit }))).toEqual([
      { name: 'Салат', amount: 200, unit: 'g' },
      { name: 'Томат', amount: null, unit: 'pcs' },
      { name: 'олії', amount: 1, unit: 'tbsp' },
    ]);
  });

  it('E3 · «Далі» without ingredients warns, «Продовжити без них» goes on', async () => {
    useDraftsStore.setState({ byId: { d1: BASE } });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('editor-next'));
    expect(screen.getByTestId('no-ingredients-sheet')).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('no-ingredients-continue'));

    expect(draft()?.step).toBe('steps');
    expect(track).toHaveBeenCalledWith('editor_step_completed', { step: 'ingredients' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/editor/[id]/steps',
      params: { id: 'd1' },
    });
  });

  it('E3 · a removed row comes back with «Скасувати»', async () => {
    await renderScreen();

    await fireEvent(screen.getByTestId('ingredient-i1-content'), 'accessibilityAction', {
      nativeEvent: { actionName: 'delete' },
    });

    expect(draft()?.ingredients).toHaveLength(0);
    expect(track).toHaveBeenCalledWith('editor_ingredient_removed');
    expect(useToastStore.getState().message).toBe('Видалено');

    await act(async () => {
      useToastStore.getState().action?.onPress();
    });
    expect(draft()?.ingredients).toEqual([FLOUR]);
  });

  it('E3 · «Видалити» on the row removes it like a swipe; there is no group or row menu', async () => {
    await renderScreen();

    expect(screen.queryByTestId('ingredient-add-group')).toBeNull();
    expect(screen.queryByTestId('ingredient-menu-i1')).toBeNull();
    await fireEvent.press(screen.getByTestId('ingredient-delete-i1'));

    expect(draft()?.ingredients).toHaveLength(0);
    expect(track).toHaveBeenCalledWith('editor_ingredient_removed');
    expect(useToastStore.getState().message).toBe('Видалено');
  });

  it('E3 · «×» leaves both editor screens', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('editor-close'));
    await fireEvent.press(screen.getByTestId('editor-close-save'));

    expect(track).toHaveBeenCalledWith('editor_closed', { step: 'ingredients', choice: 'save' });
    expect(mockRouter.dismiss).toHaveBeenCalledWith(2);
  });
});
