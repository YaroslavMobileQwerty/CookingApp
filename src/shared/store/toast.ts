import { create } from 'zustand';

export interface ToastAction {
  // «Скасувати», «Відкрити», from i18n.
  label: string;
  onPress: () => void;
}

interface ToastState {
  // An i18n-resolved message; a new one replaces the one on screen.
  message: string | null;
  action: ToastAction | null;
  // Changes with every show, so the same message shown twice restarts its timer.
  shownAt: number;
  show: (message: string, action?: ToastAction) => void;
  hide: () => void;
}

// One app-wide toast for messages that do not belong to a screen, such as «Потрібна мережа», and
// for «Видалено» with «Скасувати» in the editor. Rendered by `RootSheets`. Not persisted.
export const useToastStore = create<ToastState>()(set => ({
  message: null,
  action: null,
  shownAt: 0,
  show: (message, action) => set({ message, action: action ?? null, shownAt: Date.now() }),
  hide: () => set({ message: null, action: null }),
}));
