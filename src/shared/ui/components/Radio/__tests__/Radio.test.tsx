import { fireEvent, render, screen } from '@testing-library/react-native';

import { Radio } from '~/shared/ui/components/Radio';

describe('Radio', () => {
  it('reports its state and calls onSelect', async () => {
    const onSelect = jest.fn();
    await render(<Radio isSelected={false} onSelect={onSelect} label="Спам або реклама" />);

    const radio = screen.getByRole('radio', { name: 'Спам або реклама' });
    expect(radio).not.toBeChecked();

    await fireEvent.press(radio);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('shows the selected option as checked', async () => {
    await render(<Radio isSelected onSelect={jest.fn()} label="Образливий вміст" />);

    expect(screen.getByRole('radio', { name: 'Образливий вміст' })).toBeChecked();
  });

  it('ignores presses when disabled', async () => {
    const onSelect = jest.fn();
    await render(<Radio isSelected={false} onSelect={onSelect} label="інше" isDisabled />);

    await fireEvent.press(screen.getByRole('radio', { name: 'інше' }));
    expect(onSelect).not.toHaveBeenCalled();
  });
});
