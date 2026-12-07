import { fireEvent, render, screen } from '@testing-library/react-native';

import { AccountDetails } from '~/screens/PeopleScreens/Settings/sections/AccountDetails';
import i18n from '~/shared/i18n';

describe('AccountDetails', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('shows the email and linked sign-ins, and «Вийти»', async () => {
    const onSignOut = jest.fn();
    await render(
      <AccountDetails
        email="cook@example.com"
        methods="Google, Пошта"
        onSignOut={onSignOut}
        onDelete={jest.fn()}
      />,
    );

    expect(screen.getByText('cook@example.com')).toBeTruthy();
    expect(screen.getByText('Google, Пошта')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Вийти' }));
    expect(onSignOut).toHaveBeenCalled();
  });

  it('leaves out the email row when the account has none', async () => {
    await render(
      <AccountDetails email={null} methods="Apple" onSignOut={jest.fn()} onDelete={jest.fn()} />,
    );

    expect(screen.queryByText('Пошта')).toBeNull();
    expect(screen.getByText('Apple')).toBeTruthy();
  });
});
