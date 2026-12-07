import { render, screen } from '@testing-library/react-native';

import { Avatar } from '~/shared/ui/components/Avatar';

describe('Avatar', () => {
  it('shows the first letter of the name, capitalised, hidden from screen readers', async () => {
    await render(<Avatar name=" олена" />);

    expect(screen.queryByText('О')).toBeNull();
    expect(screen.getByText('О', { includeHiddenElements: true })).toBeTruthy();
  });

  it('is an image only when it is labelled', async () => {
    await render(<Avatar name="Олена" size="lg" accessibilityLabel="Олена" />);

    expect(screen.getByRole('image', { name: 'Олена' })).toBeTruthy();
  });

  it('shows the photo instead of the letter when there is one', async () => {
    await render(<Avatar name="Олена" imageUri="file:///avatar.jpg" testID="avatar" />);

    expect(screen.getByTestId('avatar-image', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('О', { includeHiddenElements: true })).toBeNull();
  });
});
