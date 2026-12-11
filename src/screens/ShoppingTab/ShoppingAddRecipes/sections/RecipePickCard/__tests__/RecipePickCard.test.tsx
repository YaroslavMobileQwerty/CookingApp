import { fireEvent, render, screen } from '@testing-library/react-native';

import { RecipePickCard } from '~/screens/ShoppingTab/ShoppingAddRecipes/sections/RecipePickCard';
import type { PickServings } from '~/screens/ShoppingTab/ShoppingAddRecipes/sections/RecipePickCard/types';
import i18n from '~/shared/i18n';

const onToggle = jest.fn();
const onOpen = jest.fn();

const servings: PickServings = {
  value: 2,
  caption: '2 порції',
  canDecrease: true,
  canIncrease: true,
  onDecrease: jest.fn(),
  onIncrease: jest.fn(),
};

const renderCard = (picked?: PickServings) =>
  render(
    <RecipePickCard
      id="r1"
      title="Омлет"
      meta="15 хв"
      process="pan"
      servings={picked}
      onToggle={onToggle}
      onOpen={onOpen}
    />,
  );

describe('RecipePickCard', () => {
  beforeAll(() => i18n.changeLanguage('uk'));
  beforeEach(() => jest.clearAllMocks());

  it('G2 · a tap on the card chooses it; the title opens the recipe', async () => {
    await renderCard();

    const card = screen.getByTestId('shopping-add-recipe-r1');
    expect(card.props.accessibilityState.checked).toBe(false);
    expect(screen.queryByTestId('shopping-add-servings-r1-increase')).toBeNull();

    await fireEvent.press(card);
    expect(onToggle).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('shopping-add-open-r1'));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('G2 · a chosen card shows its servings', async () => {
    await renderCard(servings);

    expect(screen.getByTestId('shopping-add-recipe-r1').props.accessibilityState.checked).toBe(
      true,
    );
    await fireEvent.press(screen.getByTestId('shopping-add-servings-r1-increase'));
    expect(servings.onIncrease).toHaveBeenCalled();
  });

  it('G2 · a screen reader opens the recipe through the card action', async () => {
    await renderCard();

    await fireEvent(screen.getByTestId('shopping-add-recipe-r1'), 'accessibilityAction', {
      nativeEvent: { actionName: 'open' },
    });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
