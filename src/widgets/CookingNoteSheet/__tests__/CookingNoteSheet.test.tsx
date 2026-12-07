import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { CookingNoteSheet } from '~/widgets/CookingNoteSheet';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const dishes = [
  { recipeId: 'omelette', title: 'Омлет', ink: 'first' as const },
  { recipeId: 'salad', title: 'Салат', ink: 'second' as const },
];

describe('CookingNoteSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('F2 · «Зберегти» stays off until something is written', async () => {
    const onSave = jest.fn();
    await render(
      <CookingNoteSheet
        isOpen
        dishes={dishes.slice(0, 1)}
        initialRecipeId="omelette"
        onSave={onSave}
        onDismiss={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByTestId('note-save'));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.queryByTestId('note-dish-omelette')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('note-input'), '  менше солі ');
    await fireEvent.press(screen.getByTestId('note-save'));
    expect(onSave).toHaveBeenCalledWith('omelette', 'менше солі');
  });

  it('F2 · with several dishes the note goes to the chosen one', async () => {
    const onSave = jest.fn();
    await render(
      <CookingNoteSheet
        isOpen
        dishes={dishes}
        initialRecipeId="omelette"
        onSave={onSave}
        onDismiss={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByTestId('note-dish-salad'));
    await fireEvent.changeText(screen.getByTestId('note-input'), 'більше кропу');
    await fireEvent.press(screen.getByTestId('note-save'));
    expect(onSave).toHaveBeenCalledWith('salad', 'більше кропу');
  });
});
