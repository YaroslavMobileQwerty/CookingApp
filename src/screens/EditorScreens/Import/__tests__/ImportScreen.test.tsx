import { render, screen } from '@testing-library/react-native';

import { ImportScreen } from '~/screens/EditorScreens/Import';

describe('ImportScreen', () => {
  it('renders the E5 placeholder', async () => {
    await render(<ImportScreen />);

    expect(screen.getByTestId('screen-E5')).toBeTruthy();
  });
});
