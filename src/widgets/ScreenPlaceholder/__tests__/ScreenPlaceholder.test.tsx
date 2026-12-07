import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ScreenPlaceholder } from '~/widgets/ScreenPlaceholder';

describe('ScreenPlaceholder', () => {
  it('shows the screen code', async () => {
    await render(<ScreenPlaceholder code="D1" />);

    expect(screen.getByTestId('screen-D1')).toBeTruthy();
    expect(screen.getByText('D1')).toBeTruthy();
  });

  it('renders what it is given under the code', async () => {
    await render(
      <ScreenPlaceholder code="B1">
        <Text>extra</Text>
      </ScreenPlaceholder>,
    );

    expect(screen.getByText('extra')).toBeTruthy();
  });
});
