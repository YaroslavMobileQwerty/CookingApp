import { fireEvent, render, screen } from '@testing-library/react-native';

import { RecipeHits } from '~/screens/ShoppingTab/ShoppingList/sections/RecipeHits';
import i18n from '~/shared/i18n';

const HITS = [
  { id: 'borsch', title: 'Борщ', process: 'pot' as const, isAdded: false },
  { id: 'omelette', title: 'Омлет', process: 'pan' as const, isAdded: true },
];

describe('RecipeHits', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('opens a recipe from its title and adds it from the check', async () => {
    const onOpen = jest.fn();
    const onAdd = jest.fn();
    await render(<RecipeHits hits={HITS} onOpen={onOpen} onAdd={onAdd} testID="hits" />);

    await fireEvent.press(screen.getByLabelText('Відкрити рецепт «Борщ»'));
    expect(onOpen).toHaveBeenCalledWith(HITS[0]);
    await fireEvent.press(screen.getByLabelText('Додати «Борщ» у список'));
    expect(onAdd).toHaveBeenCalledWith(HITS[0]);
  });

  it('shows a filled check for a recipe already in the list and does not add it again', async () => {
    const onAdd = jest.fn();
    await render(<RecipeHits hits={HITS} onOpen={jest.fn()} onAdd={onAdd} testID="hits" />);

    const check = screen.getByTestId('hits-omelette-add');
    expect(check).toHaveAccessibleName('«Омлет» вже в списку');
    expect(check).toBeDisabled();
    await fireEvent.press(check);
    expect(onAdd).not.toHaveBeenCalled();
  });
});
