import { fireEvent, render, screen } from '@testing-library/react-native';

import type { Recipe } from '~/domain/recipe/types';
import i18n from '~/shared/i18n';
import { AddRecipeSheet } from '~/widgets/AddRecipeSheet';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

// Only what the sheet reads: the title and the ingredient names.
const recipe = (id: string, title: string, ingredients: string[]) =>
  ({ id, title, ingredients: ingredients.map(name => ({ name })) }) as unknown as Recipe;

const RECIPES = [
  recipe('borsch', 'Борщ', ['буряк', 'капуста']),
  recipe('pasta', 'Паста з томатами', ['спагеті', 'томати']),
  recipe('omelette', 'Омлет', ['яйця', 'молоко']),
];

describe('AddRecipeSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('narrows the list by title and by ingredient', async () => {
    await render(
      <AddRecipeSheet
        isOpen
        recipes={RECIPES}
        inSession={new Set()}
        onPick={jest.fn()}
        onDismiss={jest.fn()}
      />,
    );

    await fireEvent.changeText(screen.getByTestId('add-recipe-search'), 'паст');
    expect(screen.getByText('Паста з томатами')).toBeTruthy();
    expect(screen.queryByText('Борщ')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('add-recipe-search'), 'яйц');
    expect(screen.getByText('Омлет')).toBeTruthy();
    expect(screen.queryByText('Паста з томатами')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('add-recipe-search'), 'суші');
    expect(screen.getByText('Такого рецепта в книзі немає')).toBeTruthy();
  });

  it('picks a recipe from the narrowed list', async () => {
    const onPick = jest.fn();
    await render(
      <AddRecipeSheet
        isOpen
        recipes={RECIPES}
        inSession={new Set()}
        onPick={onPick}
        onDismiss={jest.fn()}
      />,
    );

    await fireEvent.changeText(screen.getByTestId('add-recipe-search'), 'борщ');
    await fireEvent.press(screen.getByTestId('add-recipe-borsch'));

    expect(onPick).toHaveBeenCalledWith(RECIPES[0]);
  });
});
