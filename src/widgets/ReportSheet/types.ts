import type { ReportReason } from '~/domain/moderation/reports';

export interface ReportSheetProps {
  isOpen: boolean;
  // `form` before «Надіслати», `sent` after it.
  phase: 'form' | 'sent';
  reason: ReportReason | null;
  comment: string;
  isSending: boolean;
  // «Заблокувати автора» shows only when the reported thing has an author other than me.
  canBlockAuthor: boolean;
  onReason: (reason: ReportReason) => void;
  onComment: (comment: string) => void;
  onSubmit: () => void;
  onBlockAuthor: () => void;
  onDone: () => void;
  // Swipe down, scrim tap or «×»: closed without sending.
  onDismiss: () => void;
}
