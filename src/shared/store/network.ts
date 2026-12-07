import { create } from 'zustand';

interface NetworkState {
  isOnline: boolean;
  // When the network went away, for `offline_exited {offline_sec}`.
  offlineSince: number | null;
  setOnline: (isOnline: boolean, now: number) => void;
}

// Not persisted: the status is read again on every launch.
export const useNetworkStore = create<NetworkState>()(set => ({
  isOnline: true,
  offlineSince: null,
  setOnline: (isOnline, now) => set({ isOnline, offlineSince: isOnline ? null : now }),
}));
