import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '~/shared/ui/components/Button';

describe('Button', () => {
  it('calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Готово" onPress={onPress} testID="done" />);

    await fireEvent.press(screen.getByRole('button', { name: 'Готово' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each(['primary', 'secondary', 'ghost', 'danger'] as const)(
    'renders the %s variant',
    async variant => {
      await render(
        <Button label="Дія" onPress={jest.fn()} variant={variant} size="md" icon="plus" />,
      );

      expect(screen.getByText('Дія')).toBeTruthy();
    },
  );

  it('ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Далі" onPress={onPress} isDisabled />);

    const button = screen.getByRole('button', { name: 'Далі' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  it('shows a spinner instead of the label while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Зберегти" onPress={onPress} isLoading />);

    const button = screen.getByRole('button', { name: 'Зберегти' });
    await fireEvent.press(button);

    expect(screen.queryByText('Зберегти')).toBeNull();
    expect(button).toBeBusy();
    expect(onPress).not.toHaveBeenCalled();
  });
});
