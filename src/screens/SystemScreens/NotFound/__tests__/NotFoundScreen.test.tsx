import { render, screen } from '@testing-library/react-native';

import { NotFoundScreen } from '~/screens/SystemScreens/NotFound';

describe('NotFoundScreen', () => {
  it('renders the NotFound placeholder', async () => {
    await render(<NotFoundScreen />);

    expect(screen.getByTestId('screen-NotFound')).toBeTruthy();
  });
});
