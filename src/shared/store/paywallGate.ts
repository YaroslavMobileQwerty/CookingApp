import { create } from 'zustand';

import type { PaywallTrigger } from '~/domain/subscription/triggers';

// J1 «Продовжити»: «успіх — екран закривається, перервана дія продовжується». The action a limit
// interrupted waits here while J1 is open; «×» drops it. Not persisted: an interrupted action does
// not survive a restart (the same as the account gate).

interface PaywallRequest {
  trigger: PaywallTrigger;
  resume: (() => void) | null;
}

interface PaywallGateState {
  request: PaywallRequest | null;
  open: (trigger: PaywallTrigger, resume: (() => void) | null) => void;
  // Hands the waiting action over once and forgets it.
  take: () => (() => void) | null;
  drop: () => void;
}

export const usePaywallGateStore = create<PaywallGateState>()((set, get) => ({
  request: null,
  open: (trigger, resume) => set({ request: { trigger, resume } }),
  take: () => {
    const resume = get().request?.resume ?? null;
    set({ request: null });
    return resume;
  },
  drop: () => set({ request: null }),
}));
