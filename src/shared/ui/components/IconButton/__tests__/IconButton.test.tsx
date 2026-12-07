import { fireEvent, render, screen } from '@testing-library/react-native';

import { IconButton } from '~/shared/ui/components/IconButton';

describe('IconButton', () => {
  it('is announced by its label and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="close" accessibilityLabel="Закрити" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Закрити' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(
      <IconButton icon="share" accessibilityLabel="Поділитись" onPress={onPress} isDisabled />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Поділитись' }));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('keeps a 44 pt touch area when small', async () => {
    await render(
      <IconButton icon="close" accessibilityLabel="Закрити" onPress={jest.fn()} size="sm" />,
    );

    const button = screen.getByRole('button', { name: 'Закрити' });
    const { hitSlop } = button.props as { hitSlop: number };
    expect(32 + 2 * hitSlop).toBeGreaterThanOrEqual(44);
  });
});
