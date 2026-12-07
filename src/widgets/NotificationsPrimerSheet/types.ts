export interface NotificationsPrimerSheetProps {
  isOpen: boolean;
  // The system will not ask again: «Відкрити налаштування» replaces «Увімкнути сповіщення».
  isBlocked: boolean;
  // The sample notification's lock screen, ready to show («пʼятниця, 5 грудня», «18:52»).
  dateText: string;
  timeText: string;
  onEnable: () => void;
  onOpenSettings: () => void;
  onNotNow: () => void;
  // Swipe down or a scrim tap: closed without an answer.
  onDismiss: () => void;
}
