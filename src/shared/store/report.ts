import { create } from 'zustand';

import type { ReportTarget } from '~/domain/moderation/reports';

// The one I6 sheet of the app (`sheet_report`), opened from a recipe now and from comments,
// photos and profiles with phase 4. Rendered by `RootSheets`. Not persisted.

interface ReportState {
  target: ReportTarget | null;
  // What the opener does once the author is blocked (D1 goes back: the recipe is gone for me).
  onBlocked: (() => void) | null;
  open: (target: ReportTarget, onBlocked?: () => void) => void;
  close: () => void;
}

export const useReportStore = create<ReportState>()(set => ({
  target: null,
  onBlocked: null,
  open: (target, onBlocked) => set({ target, onBlocked: onBlocked ?? null }),
  close: () => set({ target: null, onBlocked: null }),
}));
