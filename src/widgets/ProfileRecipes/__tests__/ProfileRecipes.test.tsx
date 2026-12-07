import { fireEvent, render, screen } from '@testing-library/react-native';

import { ProfileRecipes } from '~/widgets/ProfileRecipes';

const LABELS = { recipes: 'Рецепти', photos: 'Фото' };
const RECIPES = [
  { id: 'r1', title: 'Борщ', meta: '1 год', process: 'pot' as const },
  { id: 'r2', title: 'Млинці', meta: '30 хв', process: 'pan' as const },
];

describe('ProfileRecipes', () => {
  it('lists the recipes and opens the one tapped with its position', async () => {
    const onRecipePress = jest.fn();
    await render(
      <ProfileRecipes
        tab="recipes"
        tabLabels={LABELS}
        onTabChange={jest.fn()}
        recipes={RECIPES}
        emptyText="Порожньо"
        onRecipePress={onRecipePress}
        testID="list"
      />,
    );

    await fireEvent.press(screen.getByTestId('list-recipe-r2'));
    expect(onRecipePress).toHaveBeenCalledWith('r2', 1);
  });

  it('switches the tab and says when a tab is empty', async () => {
    const onTabChange = jest.fn();
    await render(
      <ProfileRecipes
        tab="photos"
        tabLabels={LABELS}
        onTabChange={onTabChange}
        recipes={RECIPES}
        emptyText="Фото страв ще немає"
        onRecipePress={jest.fn()}
        testID="list"
      />,
    );

    expect(screen.getByText('Фото страв ще немає')).toBeTruthy();
    await fireEvent.press(screen.getByText('Рецепти'));
    expect(onTabChange).toHaveBeenCalledWith('recipes');
  });
});
