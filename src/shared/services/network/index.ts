import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

// Network status for J2 · Офлайн (docs/06-interactions/J-system.md), from the device. A
// development build can still pretend the network is gone (B1 · «Імітувати офлайн») to walk the
// offline states; that override lasts until it is switched back.
type Listener = (isOnline: boolean) => void;

let deviceOnline = true;
let override: boolean | null = null;
const listeners = new Set<Listener>();
let stopDevice: (() => void) | null = null;

const current = () => override ?? deviceOnline;

// «Unknown» (right after launch) counts as online: J2 shows only a known loss of network.
const isStateOnline = (state: NetInfoState) =>
  state.isConnected !== false && state.isInternetReachable !== false;

const update = (change: () => void) => {
  const before = current();
  change();
  const after = current();
  if (after !== before) listeners.forEach(listener => listener(after));
};

export const getIsOnline = (): boolean => current();

export const subscribeNetwork = (listener: Listener): (() => void) => {
  listeners.add(listener);
  stopDevice ??= NetInfo.addEventListener(state => {
    update(() => {
      deviceOnline = isStateOnline(state);
    });
  });
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopDevice?.();
      stopDevice = null;
    }
  };
};

// Development and tests only: pretend the network went away or came back. Asking for what the
// device already reports drops the pretence.
export const setMockOnline = (next: boolean) => {
  update(() => {
    override = next === deviceOnline ? null : next;
  });
};
