import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { PersonAvatar } from '~/widgets/PersonAvatar';

describe('PersonAvatar', () => {
  const renderAvatar = (avatarPath: string | null) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PersonAvatar name="Оксана" avatarPath={avatarPath} testID="avatar" />
      </QueryClientProvider>,
    );

  it('shows the letter without a photo', async () => {
    await renderAvatar(null);

    expect(screen.getByText('О', { includeHiddenElements: true })).toBeTruthy();
  });

  it('shows the photo once its link is known', async () => {
    await renderAvatar('file:///avatar.jpg');

    expect(await screen.findByTestId('avatar-image', { includeHiddenElements: true })).toBeTruthy();
  });
});
