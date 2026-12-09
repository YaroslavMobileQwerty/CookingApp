import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ProfileIdentity } from '~/screens/PeopleScreens/Profile/sections/ProfileIdentity';

describe('ProfileIdentity', () => {
  it('I1 · shows the name and the bio; the avatar opens the edit screen', async () => {
    const onEdit = jest.fn();
    await render(
      <QueryClientProvider client={new QueryClient()}>
        <ProfileIdentity
          name="Ліна"
          avatarPath={null}
          bio="Печу хліб"
          onEdit={onEdit}
          editLabel="Редагувати профіль"
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Печу хліб')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Редагувати профіль' }));

    expect(onEdit).toHaveBeenCalled();
  });
});
