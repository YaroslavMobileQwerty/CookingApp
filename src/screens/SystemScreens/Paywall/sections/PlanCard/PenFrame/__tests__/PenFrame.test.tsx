import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { PenFrame } from '~/screens/SystemScreens/Paywall/sections/PlanCard/PenFrame';

describe('PenFrame', () => {
  it('keeps the marked text readable under the stroke', async () => {
    await render(
      <PenFrame mark="circle" testID="frame">
        <Text>$0.99</Text>
      </PenFrame>,
    );
    expect(screen.getByText('$0.99')).toBeTruthy();

    await render(
      <PenFrame mark="strike">
        <Text>$4.99</Text>
      </PenFrame>,
    );
    expect(screen.getByText('$4.99')).toBeTruthy();
  });
});
