export interface HomeHeaderProps {
  greeting: string;
  // «пʼятниця, 5 грудня».
  date: string;
  hasUnread: boolean;
  // Absent while the community is off: there is no feed for the bell to open.
  onNotifications?: () => void;
}
