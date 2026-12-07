import type { FriendCooked } from '~/shared/api/comments';

export interface FriendsBlockProps {
  // A guest or someone without friends sees the «Знайди друзів» hint instead of the strip.
  hasFriends: boolean;
  items: readonly FriendCooked[];
  onRecipe: (item: FriendCooked) => void;
  onPhoto: (item: FriendCooked) => void;
  onFriend: (item: FriendCooked) => void;
  onFindFriends: () => void;
}
