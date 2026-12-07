import { fireEvent, render, screen } from '@testing-library/react-native';

import { AddOwnChip } from '~/screens/EntryScreens/Tastes/sections/AddOwnChip';

describe('AddOwnChip', () => {
  it('opens a field on tap and adds the typed text on Enter', async () => {
    const onAdd = jest.fn();
    await render(
      <AddOwnChip label="Додати своє" placeholder="Назва продукту" maxLength={40} onAdd={onAdd} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Додати своє' }));
    await fireEvent.changeText(screen.getByPlaceholderText('Назва продукту'), 'кріп');
    await fireEvent(screen.getByPlaceholderText('Назва продукту'), 'submitEditing');

    expect(onAdd).toHaveBeenCalledWith('кріп');
    expect(screen.getByRole('button', { name: 'Додати своє' })).toBeTruthy();
  });

  it('adds nothing for an empty name', async () => {
    const onAdd = jest.fn();
    await render(
      <AddOwnChip label="Додати своє" placeholder="Назва продукту" maxLength={40} onAdd={onAdd} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Додати своє' }));
    await fireEvent(screen.getByPlaceholderText('Назва продукту'), 'submitEditing');

    expect(onAdd).not.toHaveBeenCalled();
  });
});
