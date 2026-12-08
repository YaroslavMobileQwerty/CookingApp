import { render, screen } from '@testing-library/react-native';

import { ProgressBar } from '~/shared/ui/components/ProgressBar';

describe('ProgressBar', () => {
  it('reports the share done to screen readers', async () => {
    await render(<ProgressBar progress={0.25} accessibilityLabel="Крок 3 з 8" />);

    const bar = screen.getByRole('progressbar', { name: 'Крок 3 з 8' });
    expect(bar).toHaveAccessibilityValue({ min: 0, max: 100, now: 25 });
  });

  it('keeps the value between empty and full', async () => {
    const { rerender } = await render(<ProgressBar progress={1.4} testID="bar" />);
    expect(screen.getByTestId('bar')).toHaveAccessibilityValue({ now: 100 });

    await rerender(<ProgressBar progress={-0.2} testID="bar" />);
    expect(screen.getByTestId('bar')).toHaveAccessibilityValue({ now: 0 });
  });
});
