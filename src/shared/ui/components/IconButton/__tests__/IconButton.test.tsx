import { fireEvent, render, screen } from '@testing-library/react-native';

import { IconButton } from '~/shared/ui/components/IconButton';

// The real glyph is SVG; the probe draws its name so a test can tell which glyph is shown.
jest.mock('~/shared/ui/icons/Icon', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { Icon: ({ name }: { name: string }) => <Text testID={`glyph-${name}`}>{name}</Text> };
});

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

  it('draws the filled twin while selected', async () => {
    const props = {
      icon: 'bookmark' as const,
      selectedIcon: 'bookmarkFilled' as const,
      accessibilityLabel: 'Закладка',
      onPress: jest.fn(),
    };

    const view = await render(<IconButton {...props} />);
    expect(screen.getByTestId('glyph-bookmark')).toBeTruthy();

    await view.rerender(<IconButton {...props} isSelected />);
    expect(screen.getByTestId('glyph-bookmarkFilled')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Закладка' }).props.accessibilityState).toMatchObject(
      { selected: true },
    );
  });
});
