import { fireEvent, render, screen } from '@testing-library/react-native';

import { UnsureValue } from '~/screens/EditorScreens/Review/sections/ReviewStepRow/UnsureValue';
import i18n from '~/shared/i18n';

describe('UnsureValue', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('is a button that names its value and opens the check', async () => {
    const onPress = jest.fn();
    await render(<UnsureValue text="8 хв" onPress={onPress} testID="value" />);

    const value = screen.getByTestId('value');
    expect(value).toHaveProp('accessibilityRole', 'button');
    expect(value).toHaveProp('accessibilityLabel', '8 хв');
    expect(value).toHaveProp('accessibilityHint', 'Перевірити значення');

    await fireEvent.press(value);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
