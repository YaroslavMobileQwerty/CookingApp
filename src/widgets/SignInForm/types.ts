import type { track } from '~/shared/services/analytics';

export interface SignInFormProps {
  // «Збережемо твою книгу» on A4; the reason for the interrupted action in the sheet.
  title: string;
  // Called once an identity is linked; the caller decides where the person goes next.
  onSucceeded: () => void;
  // «Продовжити без акаунта». The sheet has no such button (A4 table), so it passes nothing.
  onSkip?: () => void;
  // The caller's `track`: the form reports the rows of the A4 table through it, because a
  // widget does not import the analytics service itself.
  onTrack: typeof track;
}
