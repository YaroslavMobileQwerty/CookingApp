import { fireEvent, render, screen } from '@testing-library/react-native';

import { SettingsGroups } from '~/screens/PeopleScreens/Profile/sections/SettingsGroups';

describe('SettingsGroups', () => {
  it('I1 · a row says its name and value and opens its group', async () => {
    const onOpen = jest.fn();
    await render(
      <SettingsGroups
        rows={[
          { group: 'general', icon: 'globe', title: 'Одиниці та мова', subtitle: 'Метричні' },
          { group: 'cooking', icon: 'timer', title: 'Таймери' },
        ]}
        onOpen={onOpen}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Одиниці та мова, Метричні' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Таймери' }));

    expect(onOpen.mock.calls).toEqual([['general'], ['cooking']]);
  });
});
