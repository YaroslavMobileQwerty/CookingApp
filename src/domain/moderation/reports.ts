import { z } from 'zod';

// I6 · Скарга (docs/06-interactions/I-people.md): what can be reported, the reasons, and when
// «Надіслати» is active. The same values are checked by `reports` on the server.

export const REPORT_TARGET_KINDS = ['recipe', 'comment', 'photo', 'user'] as const;
export type ReportTargetKind = (typeof REPORT_TARGET_KINDS)[number];

// In the order the sheet lists them: спам, образливий вміст, небезпечна порада, чуже авторство,
// інше.
export const REPORT_REASONS = ['spam', 'offensive', 'dangerous', 'not_author', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_COMMENT_MAX = 500;

export interface ReportTarget {
  kind: ReportTargetKind;
  id: string;
  // The author of what is reported, for «Заблокувати автора». None for a base recipe.
  userId?: string;
}

// «Надіслати» is active once a reason is chosen; «інше» also needs a comment.
export const canSubmitReport = (reason: ReportReason | null, comment: string): boolean => {
  if (!reason) return false;
  if (comment.length > REPORT_COMMENT_MAX) return false;
  return reason !== 'other' || comment.trim().length > 0;
};

// Only what lives on the server can be reported or blocked: its id is a uuid. The recipes that ship
// with the app ('ref-…', author 'reference') and the device's own placeholders ('base', 'local')
// are not, so they get no «Поскаржитись» and no «Заблокувати автора».
const serverId = z.uuid();
export const isServerId = (id: string | undefined): id is string =>
  id !== undefined && serverId.safeParse(id).success;
