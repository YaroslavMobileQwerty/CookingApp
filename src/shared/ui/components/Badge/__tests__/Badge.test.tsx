import { render, screen } from '@testing-library/react-native';

import { Badge } from '~/shared/ui/components/Badge';

describe('Badge', () => {
  it('shows the count', async () => {
    await render(<Badge count={3} />);

    // Hidden from screen readers: the control it sits on reads the count.
    expect(screen.queryByText('3')).toBeNull();
    expect(screen.getByText('3', { includeHiddenElements: true })).toBeTruthy();
  });

  it('is a dot without a count', async () => {
    await render(<Badge testID="badge" />);

    expect(screen.getByTestId('badge', { includeHiddenElements: true })).toBeEmptyElement();
  });
});
