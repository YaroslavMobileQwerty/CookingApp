import type { IconName } from '~/shared/ui/icons/glyphs';

export interface TabBarItem {
  key: string;
  label: string;
  icon: IconName;
  // Unbought items on «Покупки».
  badgeCount?: number;
  // Unread notifications on «Профіль»: a dot without a number.
  hasBadgeDot?: boolean;
  // Overrides the label for screen readers, for a tab whose badge carries a count.
  accessibilityLabel?: string;
}

export interface TabBarProps {
  items: readonly TabBarItem[];
  activeKey: string;
  onTabPress: (key: string) => void;
  testID?: string;
}
