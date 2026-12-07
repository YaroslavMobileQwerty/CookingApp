import { fireEvent, render, screen } from '@testing-library/react-native';

import { Checkbox } from '~/shared/ui/components/Checkbox';

describe('Checkbox', () => {
  it('reports its state and asks for the opposite one', async () => {
    const onToggle = jest.fn();
    await render(<Checkbox isChecked={false} onToggle={onToggle} label="Духовка" />);

    const box = screen.getByRole('checkbox', { name: 'Духовка' });
    expect(box).not.toBeChecked();

    await fireEvent.press(box);
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('can be unchecked', async () => {
    const onToggle = jest.fn();
    await render(<Checkbox isChecked onToggle={onToggle} label="Мультиварка" />);

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Мультиварка' }));
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('ignores presses when disabled', async () => {
    const onToggle = jest.fn();
    await render(<Checkbox isChecked={false} onToggle={onToggle} label="Гриль" isDisabled />);

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Гриль' }));
    expect(onToggle).not.toHaveBeenCalled();
  });
});
