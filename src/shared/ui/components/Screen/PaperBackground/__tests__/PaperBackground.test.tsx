import { render, screen } from '@testing-library/react-native';

import { PaperBackground } from '~/shared/ui/components/Screen/PaperBackground';

describe('PaperBackground', () => {
  it('draws the lines without catching touches', async () => {
    await render(<PaperBackground />);

    expect(screen.getByTestId('paper-background').props.pointerEvents).toBe('none');
  });
});
