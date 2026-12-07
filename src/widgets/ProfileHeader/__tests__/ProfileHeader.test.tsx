import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ProfileHeader } from '~/widgets/ProfileHeader';

describe('ProfileHeader', () => {
  it('shows the name, the bio and the buttons; the avatar opens editing', async () => {
    const onAvatarPress = jest.fn();
    await render(
      <QueryClientProvider client={new QueryClient()}>
        <ProfileHeader
          name="Оксана"
          avatarPath={null}
          bio="Печу щонеділі"
          onAvatarPress={onAvatarPress}
          avatarLabel="Змінити фото профілю"
          testID="header"
        >
          <Text>Редагувати</Text>
        </ProfileHeader>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('header', { name: 'Оксана' })).toBeTruthy();
    expect(screen.getByText('Печу щонеділі')).toBeTruthy();
    expect(screen.getByText('Редагувати')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Змінити фото профілю' }));
    expect(onAvatarPress).toHaveBeenCalled();
  });
});
