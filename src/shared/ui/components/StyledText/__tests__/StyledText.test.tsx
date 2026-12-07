import { render, screen } from '@testing-library/react-native';

import { StyledText } from '~/shared/ui/components/StyledText';
import { MAX_FONT_SIZE_MULTIPLIER, TEXT_VARIANTS } from '~/shared/ui/components/StyledText/styles';
import { paperTheme } from '~/shared/ui/styles/theme';

describe('StyledText', () => {
  it('renders its text', async () => {
    await render(<StyledText variant="body">Збий яйця</StyledText>);

    expect(screen.getByText('Збий яйця')).toBeTruthy();
  });

  it('caps text scaling at 130 %', async () => {
    await render(<StyledText variant="titleLg">Крок</StyledText>);

    expect(screen.getByText('Крок').props.maxFontSizeMultiplier).toBe(MAX_FONT_SIZE_MULTIPLIER);
    expect(MAX_FONT_SIZE_MULTIPLIER).toBe(1.3);
  });

  it('passes accessibility props through', async () => {
    await render(
      <StyledText variant="titleMd" accessibilityRole="header" testID="title">
        Омлет
      </StyledText>,
    );

    expect(screen.getByRole('header')).toBeTruthy();
    expect(screen.getByTestId('title')).toBeTruthy();
  });

  it('knows every typography variant of the theme', () => {
    expect([...TEXT_VARIANTS].sort()).toEqual(Object.keys(paperTheme.typography).sort());
  });
});
