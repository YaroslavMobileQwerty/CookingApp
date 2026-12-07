import { fireEvent, render, screen } from '@testing-library/react-native';

import { BellButton } from '~/widgets/BellButton';

describe('BellButton', () => {
  it('says there is something unread and shows the dot', async () => {
    const onPress = jest.fn();
    await render(
      <BellButton
        hasUnread
        label="Сповіщення"
        unreadLabel="Сповіщення, є непрочитані"
        onPress={onPress}
        testID="bell"
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Сповіщення, є непрочитані' }));
    expect(onPress).toHaveBeenCalled();
    expect(screen.getByTestId('bell-dot', { includeHiddenElements: true })).toBeTruthy();
  });

  it('has no dot when everything is read', async () => {
    await render(
      <BellButton
        hasUnread={false}
        label="Сповіщення"
        unreadLabel="Сповіщення, є непрочитані"
        onPress={jest.fn()}
        testID="bell"
      />,
    );

    expect(screen.getByRole('button', { name: 'Сповіщення' })).toBeTruthy();
    expect(screen.queryByTestId('bell-dot', { includeHiddenElements: true })).toBeNull();
  });
});
