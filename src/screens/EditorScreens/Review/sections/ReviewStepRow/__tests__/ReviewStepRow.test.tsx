import { fireEvent, render, screen } from '@testing-library/react-native';

import { ReviewStepRow } from '~/screens/EditorScreens/Review/sections/ReviewStepRow';
import i18n from '~/shared/i18n';

describe('ReviewStepRow', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('prints a sure timer as text and an unsure one as a pill that opens the check', async () => {
    const onValuePress = jest.fn();
    const { rerender } = await render(
      <ReviewStepRow
        number="1"
        title="Зварити пасту"
        track="Каструля"
        duration={{ text: '10 хв', isHighlighted: false }}
        unsure={[]}
        onValuePress={onValuePress}
        testID="row"
      />,
    );

    expect(screen.getByText('Каструля')).toBeTruthy();
    expect(screen.getByTestId('row-duration-text')).toBeTruthy();
    expect(screen.queryByTestId('row-duration')).toBeNull();

    await rerender(
      <ReviewStepRow
        number="1"
        title="Зварити пасту"
        duration={{ text: '10 хв', isHighlighted: true }}
        unsure={[{ field: 'track', text: 'Каструля' }]}
        onValuePress={onValuePress}
        testID="row"
      />,
    );

    await fireEvent.press(screen.getByTestId('row-duration'));
    await fireEvent.press(screen.getByTestId('row-track'));
    expect(onValuePress).toHaveBeenNthCalledWith(1, 'duration');
    expect(onValuePress).toHaveBeenNthCalledWith(2, 'track');
  });
});
