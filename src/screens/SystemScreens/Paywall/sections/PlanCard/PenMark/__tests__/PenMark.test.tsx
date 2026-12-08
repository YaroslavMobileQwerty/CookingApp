import { render, screen } from '@testing-library/react-native';

import { PenMark } from '~/screens/SystemScreens/Paywall/sections/PlanCard/PenMark';

describe('PenMark', () => {
  it('draws a tick or an arrow, hidden from the screen reader', async () => {
    await render(<PenMark kind="tick" testID="tick" />);
    expect(screen.getByTestId('tick', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('tick')).toBeNull();

    await render(<PenMark kind="arrow" testID="arrow" />);
    expect(screen.getByTestId('arrow', { includeHiddenElements: true })).toBeTruthy();
  });
});
