import { render, screen } from '@testing-library/react-native';

import { HomeScreen } from '~/screens/TodayTab/Home';

describe('HomeScreen', () => {
  it('renders the B1 placeholder', async () => {
    await render(<HomeScreen />);

    expect(screen.getByTestId('screen-B1')).toBeTruthy();
  });
});
