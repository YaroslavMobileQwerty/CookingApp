import { render, screen } from '@testing-library/react-native';

import { ProgressDots } from '~/shared/ui/components/ProgressDots';

describe('ProgressDots', () => {
  it('marks the steps before the current one as done', async () => {
    await render(<ProgressDots total={6} current={2} testID="dots" />);

    expect(screen.getAllByTestId('dots-done')).toHaveLength(2);
    expect(screen.getAllByTestId('dots-active')).toHaveLength(1);
    expect(screen.getAllByTestId('dots-future')).toHaveLength(3);
  });

  it('reports the position to screen readers', async () => {
    await render(<ProgressDots total={6} current={2} accessibilityLabel="Крок 3 з 6" />);

    const bar = screen.getByRole('progressbar', { name: 'Крок 3 з 6' });
    expect(bar).toHaveAccessibilityValue({ min: 1, max: 6, now: 3 });
  });
});
