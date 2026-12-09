import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';

describe('Chip', () => {
  it('toggles through onPress and reports its state', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Вегетаріанське" isSelected={false} onPress={onPress} />);

    const chip = screen.getByRole('checkbox', { name: 'Вегетаріанське' });
    expect(chip).not.toBeChecked();

    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows a selected exclusion chip as checked', async () => {
    await render(<Chip label="Гриби" isSelected tone="ink" onPress={jest.fn()} />);

    expect(screen.getByRole('checkbox', { name: 'Гриби' })).toBeChecked();
  });

  it('ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Тайська" isSelected={false} onPress={onPress} isDisabled />);

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Тайська' }));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('C1 · an active filter is a button that says it takes the filter off', async () => {
    const onPress = jest.fn();
    await render(
      <Chip
        label="до 30 хв"
        isSelected
        isRemovable
        accessibilityLabel="Прибрати фільтр «до 30 хв»"
        onPress={onPress}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Прибрати фільтр «до 30 хв»' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('renders an ingredient chip that cannot be pressed', async () => {
    await render(<Chip variant="dashed" label="2 яйця" />);

    expect(screen.getByText('2 яйця')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('draws a leading node the caller passes, in place of its own glyph', async () => {
    await render(
      <Chip
        label="Сковорідка"
        leading={<View testID="place-icon" />}
        tone="outline"
        isSelected
        isAction
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByTestId('place-icon')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Сковорідка' })).toBeTruthy();
  });
});
