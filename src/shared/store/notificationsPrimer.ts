import { create } from 'zustand';

interface NotificationsPrimerRequest {
  // The cooking start A5 interrupted; it goes on after any answer.
  run: () => void;
  // The system will not ask again, so the sheet offers the settings instead.
  isBlocked: boolean;
  // When the sheet opened: the lock screen of its sample shows this moment.
  openedAt: number;
}

interface NotificationsPrimerState {
  request: NotificationsPrimerRequest | null;
  open: (run: () => void, isBlocked: boolean) => void;
  // The answer changed in the system settings while the sheet stayed open.
  setBlocked: (isBlocked: boolean) => void;
  close: () => void;
}

// Not persisted: when the sheet was last shown lives in the preferences store.
export const useNotificationsPrimerStore = create<NotificationsPrimerState>()(set => ({
  request: null,
  open: (run, isBlocked) => set({ request: { run, isBlocked, openedAt: Date.now() } }),
  setBlocked: isBlocked =>
    set(state => (state.request ? { request: { ...state.request, isBlocked } } : state)),
  close: () => set({ request: null }),
}));
