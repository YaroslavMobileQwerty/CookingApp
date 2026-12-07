import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { FriendsBlock } from '~/screens/TodayTab/Home/sections/FriendsBlock';
import type { FriendCooked } from '~/shared/api/comments';
import i18n from '~/shared/i18n';

jest.mock('~/shared/api/comments', () => ({
  ...jest.requireActual('~/shared/api/comments'),
  mediaUrl: jest.fn(),
}));
jest.mock('~/shared/api/queries/people', () => ({ useAvatarUrl: () => ({ data: undefined }) }));

const item: FriendCooked = {
  photoId: 'p1',
  recipeId: 'r1',
  recipeTitle: 'Борщ',
  friend: { id: 'f1', name: 'Оксана', avatarPath: null },
  photoPath: 'f1/p1.jpg',
  caption: '',
  createdAt: 1,
};

const handlers = () => ({
  onRecipe: jest.fn(),
  onPhoto: jest.fn(),
  onFriend: jest.fn(),
  onFindFriends: jest.fn(),
});

const renderBlock = (props: Partial<Parameters<typeof FriendsBlock>[0]>, on = handlers()) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FriendsBlock hasFriends items={[]} {...on} {...props} />
    </QueryClientProvider>,
  );

describe('FriendsBlock', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('B1 · without friends shows «Знайди друзів»', async () => {
    const on = handlers();
    await renderBlock({ hasFriends: false }, on);

    await fireEvent.press(screen.getByTestId('home-find-friends'));
    expect(on.onFindFriends).toHaveBeenCalled();
  });

  it('B1 · the photo, the friend and the recipe each open their own place', async () => {
    const on = handlers();
    await renderBlock({ items: [item] }, on);

    await fireEvent.press(screen.getByTestId('home-friend-photo-p1'));
    await fireEvent.press(screen.getByTestId('home-friend-name-p1'));
    await fireEvent.press(screen.getByTestId('home-friend-recipe-p1'));

    expect(on.onPhoto).toHaveBeenCalledWith(item);
    expect(on.onFriend).toHaveBeenCalledWith(item);
    expect(on.onRecipe).toHaveBeenCalledWith(item);
  });
});
