import { fireEvent, render, screen } from '@testing-library/react-native';

import { Card } from '~/shared/ui/components/Card';
import { StyledText } from '~/shared/ui/components/StyledText';

describe('Card', () => {
  it('renders its content without being a button', async () => {
    await render(
      <Card>
        <StyledText variant="body">Вміст</StyledText>
      </Card>,
    );

    expect(screen.getByText('Вміст')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('becomes a named button when pressable', async () => {
    const onPress = jest.fn();
    await render(
      <Card onPress={onPress} accessibilityLabel="Повернутись до готування">
        <StyledText variant="body">Омлет</StyledText>
      </Card>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Повернутись до готування' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
