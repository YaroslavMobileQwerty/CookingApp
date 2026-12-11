import { fireEvent, render, screen } from '@testing-library/react-native';

import { recipe, step } from '~/domain/recipe/__tests__/fixtures';
import type { Recipe } from '~/domain/recipe/types';
import i18n from '~/shared/i18n';
import { AddRecipeSheet } from '~/widgets/AddRecipeSheet';
import type { AddRecipeSection } from '~/widgets/AddRecipeSheet/types';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const dish = (id: string, title: string, ingredients: string[]): Recipe =>
  recipe(id, [step(`${id}-1`)], {
    title,
    ingredients: ingredients.map((name, index) => ({
      id: `${id}-i${index}`,
      name,
      amount: 1,
      unit: 'pcs',
      optional: false,
    })),
  });

const RECIPES = [
  dish('borsch', 'Борщ', ['буряк', 'капуста']),
  dish('pasta', 'Паста з томатами', ['спагеті', 'томати']),
  dish('omelette', 'Омлет', ['яйця', 'молоко']),
];

const lunch = (onPick = jest.fn()): AddRecipeSection => ({
  key: 'today',
  title: 'На обід',
  hint: 'Підібрали на сьогодні, як на головній',
  items: [{ id: 'soup', title: 'Курячий суп', meta: '50 хв', process: 'pot' }],
  onPick,
});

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

  it('picks a recipe from the narrowed list; one in the session is not pressable', async () => {
    const onPick = jest.fn();
    await render(
      <AddRecipeSheet
        isOpen
        recipes={RECIPES}
        inSession={new Set(['pasta'])}
        onPick={onPick}
        onDismiss={jest.fn()}
      />,
    );

    expect(screen.getByTestId('add-recipe-pasta')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('add-recipe-search'), 'борщ');
    await fireEvent.press(screen.getByTestId('add-recipe-borsch'));

    expect(onPick).toHaveBeenCalledWith(RECIPES[0], 0);
  });

  it('B1 · shows the book and the sections until something is typed, then only results', async () => {
    const onPickToday = jest.fn();
    await render(
      <AddRecipeSheet
        isOpen
        recipes={RECIPES}
        inSession={new Set()}
        onPick={jest.fn()}
        onDismiss={jest.fn()}
        sections={[lunch(onPickToday)]}
        bookTitle="З моєї книги"
        everywhere={{ hits: [], state: 'idle', pendingId: null, onPick: jest.fn() }}
      />,
    );

    expect(screen.getByText('З моєї книги')).toBeTruthy();
    expect(screen.getByText('На обід')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('add-recipe-today-soup'));
    expect(onPickToday).toHaveBeenCalledWith(expect.objectContaining({ id: 'soup' }), 0);

    await fireEvent.changeText(screen.getByTestId('add-recipe-search'), 'борщ');
    expect(screen.getByText('У книзі')).toBeTruthy();
    expect(screen.queryByText('На обід')).toBeNull();
  });

  it('B1 · an empty book shows the note; filter chips come off with «×»', async () => {
    const onRemove = jest.fn();
    await render(
      <AddRecipeSheet
        isOpen
        recipes={[]}
        inSession={new Set()}
        onPick={jest.fn()}
        onDismiss={jest.fn()}
        sections={[lunch()]}
        emptyBookHint="Збережені й твої рецепти з'являться тут угорі."
        filters={{ chips: [], onOpen: jest.fn(), onRemove }}
      />,
    );
    expect(screen.getByTestId('add-recipe-empty-book')).toBeTruthy();

    await render(
      <AddRecipeSheet
        isOpen
        recipes={RECIPES}
        inSession={new Set()}
        onPick={jest.fn()}
        onDismiss={jest.fn()}
        sections={[lunch()]}
        filters={{ chips: [{ key: 'time:30', label: 'до 30 хв' }], onOpen: jest.fn(), onRemove }}
      />,
    );
    expect(
      screen.getByTestId('add-recipe-filters-count', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.queryByText('На обід')).toBeNull();
    await fireEvent.press(screen.getByTestId('add-recipe-chip-time:30'));
    expect(onRemove).toHaveBeenCalledWith('time:30');
  });
});
