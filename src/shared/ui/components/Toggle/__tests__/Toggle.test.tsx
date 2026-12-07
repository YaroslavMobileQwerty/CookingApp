import { fireEvent, render, screen } from '@testing-library/react-native';

import { Toggle } from '~/shared/ui/components/Toggle';

describe('Toggle', () => {
  it('reports its state and asks for the opposite one', async () => {
    const onToggle = jest.fn();
    await render(<Toggle isOn={false} onToggle={onToggle} accessibilityLabel="Вібрація" />);

    const toggle = screen.getByRole('switch', { name: 'Вібрація' });
    expect(toggle).not.toBeChecked();

    await fireEvent.press(toggle);
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('turns off when on', async () => {
    const onToggle = jest.fn();
    await render(<Toggle isOn onToggle={onToggle} accessibilityLabel="Звук" />);

    expect(screen.getByRole('switch', { name: 'Звук' })).toBeChecked();
    await fireEvent.press(screen.getByRole('switch', { name: 'Звук' }));
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('ignores presses when disabled', async () => {
    const onToggle = jest.fn();
    await render(<Toggle isOn={false} onToggle={onToggle} accessibilityLabel="Звук" isDisabled />);

    await fireEvent.press(screen.getByRole('switch', { name: 'Звук' }));
    expect(onToggle).not.toHaveBeenCalled();
  });
});
