export interface NotificationRowProps {
  // «Коментар від Оксана», already worded.
  text: string;
  // The actor, for the avatar.
  actorName: string;
  avatarPath: string | null;
  recipeTitle: string | null;
  isRead: boolean;
  // «Непрочитане», for screen readers.
  unreadLabel: string;
  onPress: () => void;
  // A friend request answered right in the row.
  answer?: {
    acceptLabel: string;
    declineLabel: string;
    onAnswer: (accept: boolean) => void;
    isDisabled: boolean;
  };
  hasDivider: boolean;
  testID?: string;
}
