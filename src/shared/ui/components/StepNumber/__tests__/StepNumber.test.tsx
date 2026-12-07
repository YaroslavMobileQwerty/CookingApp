import { render, screen } from '@testing-library/react-native';

import { StepNumber } from '~/shared/ui/components/StepNumber';

describe('StepNumber', () => {
  it('shows the step number', async () => {
    await render(<StepNumber value="3" />);

    expect(screen.getByText('3')).toBeTruthy();
  });
});
