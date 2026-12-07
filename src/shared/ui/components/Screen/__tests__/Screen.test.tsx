import { render, screen } from '@testing-library/react-native';

import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';

describe('Screen', () => {
  it('renders its content on plain white paper by default', async () => {
    await render(
      <Screen testID="screen">
        <StyledText variant="body">Вміст</StyledText>
      </Screen>,
    );

    expect(screen.getByText('Вміст')).toBeTruthy();
    expect(screen.queryByTestId('paper-background')).toBeNull();
  });

  it('rules the paper when asked', async () => {
    await render(
      <Screen lined>
        <StyledText variant="body">Крок</StyledText>
      </Screen>,
    );

    expect(screen.getByTestId('paper-background')).toBeTruthy();
  });
});
