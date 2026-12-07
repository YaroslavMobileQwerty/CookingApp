import { render, screen } from '@testing-library/react-native';

import { Tag } from '~/shared/ui/components/Tag';

describe('Tag', () => {
  it.each([
    [{ ink: 'first' as const }],
    [{ ink: 'third' as const }],
    [{ tone: 'success' as const }],
  ])('renders its label (%o)', async props => {
    await render(<Tag label="таймер 4 хв" {...props} />);

    expect(screen.getByText('таймер 4 хв')).toBeTruthy();
  });
});
