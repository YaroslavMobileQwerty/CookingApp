export interface BellButtonProps {
  hasUnread: boolean;
  // «Сповіщення»; with unread ones the label says so (`unreadLabel`).
  label: string;
  unreadLabel: string;
  onPress: () => void;
  testID?: string;
}
