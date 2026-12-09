import { fireEvent, render, screen } from '@testing-library/react-native';

import { PlusButton } from '~/widgets/PlusButton';

describe('PlusButton', () => {
  it('is a labelled button that reports a press', async () => {
    const onPress = jest.fn();
    await render(<PlusButton accessibilityLabel="Додати" onPress={onPress} testID="plus" />);

    await fireEvent.press(screen.getByRole('button', { name: 'Додати' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
