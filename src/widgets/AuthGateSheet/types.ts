import type { track } from '~/shared/services/analytics';

export interface AuthGateSheetProps {
  isOpen: boolean;
  // Why the account is needed, for the interrupted action («Щоб коментувати, увійди»).
  reason: string;
  // Signed in: the caller runs the interrupted action.
  onSucceeded: () => void;
  // «×», swipe down or a scrim tap: the interrupted action does not run.
  onDismiss: () => void;
  onTrack: typeof track;
}
