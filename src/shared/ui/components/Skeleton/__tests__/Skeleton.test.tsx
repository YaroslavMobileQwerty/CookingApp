import { render, screen } from '@testing-library/react-native';

import { Skeleton } from '~/shared/ui/components/Skeleton';

describe('Skeleton', () => {
  it('takes the size it is given and stays out of the accessibility tree', async () => {
    await render(<Skeleton width={44} height={44} isRound testID="skeleton" />);

    expect(screen.queryByTestId('skeleton')).toBeNull();
    expect(screen.getByTestId('skeleton', { includeHiddenElements: true })).toHaveStyle({
      width: 44,
      height: 44,
    });
  });
});
