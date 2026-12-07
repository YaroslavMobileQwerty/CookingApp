// When A5 · Дозвіл на сповіщення is shown (docs/06-interactions/A-entry.md, A5): before a
// cooking start, while notifications are not allowed, and again no more often than once in
// 7 days (an assumption the docs mark as unconfirmed).

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

export const PRIMER_REPEAT_MS = 7 * 24 * 60 * 60 * 1000;

export interface PrimerState {
  permission: PermissionStatus;
  // When the sheet was last shown, or null if never.
  lastShownAt: number | null;
  now: number;
}

export const shouldShowPrimer = ({ permission, lastShownAt, now }: PrimerState): boolean => {
  if (permission === 'granted') return false;
  if (lastShownAt === null) return true;
  return now - lastShownAt >= PRIMER_REPEAT_MS;
};
