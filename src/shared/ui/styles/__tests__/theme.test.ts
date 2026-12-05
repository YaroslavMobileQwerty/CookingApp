import { paperTheme } from '~/shared/ui/styles/theme';

// Relative luminance and contrast ratio, WCAG 2.x.
const luminance = (hex: string) => {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map(c =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
};

describe('paperTheme', () => {
  const { colors } = paperTheme;

  it('keeps text on paper at 4.5:1 or better', () => {
    for (const text of [colors.text.primary, colors.text.secondary, colors.text.accent]) {
      expect(contrast(text, colors.background.paper)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps light text on every dish ink at 6:1 or better', () => {
    for (const ink of Object.values(colors.recipe)) {
      expect(contrast(colors.text.onAccent, ink)).toBeGreaterThanOrEqual(6);
    }
  });

  it('writes the first dish in the same blue as the accent', () => {
    expect(colors.recipe.first).toBe(colors.fill.accent);
  });

  it('meets the minimum touch target', () => {
    expect(paperTheme.metrics.touchMin).toBeGreaterThanOrEqual(44);
    expect(paperTheme.metrics.buttonMd).toBeGreaterThanOrEqual(paperTheme.metrics.touchMin);
    expect(paperTheme.metrics.timerChip).toBeGreaterThanOrEqual(paperTheme.metrics.touchMin);
  });
});
