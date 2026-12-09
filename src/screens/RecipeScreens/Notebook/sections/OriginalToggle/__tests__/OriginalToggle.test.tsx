import { fireEvent, render, screen } from '@testing-library/react-native';

import { OriginalToggle } from '~/screens/RecipeScreens/Notebook/sections/OriginalToggle';

describe('OriginalToggle', () => {
  it('E8 · «Оригінал» says what a tap will show and calls onPress', async () => {
    const onPress = jest.fn();
    await render(
      <OriginalToggle
        label="Оригінал"
        accessibilityLabel="Показати оригінал"
        isOn={false}
        onPress={onPress}
        testID="notebook-original"
      />,
    );

    expect(screen.getByText('Оригінал')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Показати оригінал' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('E8 · while the original is shown the pill is selected', async () => {
    await render(
      <OriginalToggle
        label="Оригінал"
        accessibilityLabel="Показати мої правки"
        isOn
        onPress={jest.fn()}
        testID="notebook-original"
      />,
    );

    expect(screen.getByTestId('notebook-original')).toBeSelected();
  });
});
