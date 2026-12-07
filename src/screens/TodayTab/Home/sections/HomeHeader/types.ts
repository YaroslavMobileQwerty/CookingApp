export interface HomeHeaderProps {
  greeting: string;
  // «пʼятниця, 5 грудня».
  date: string;
  hasUnread: boolean;
  onNotifications: () => void;
}
