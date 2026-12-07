import { AppState } from 'react-native';
import { createJSONStorage, type PersistOptions, type StateStorage } from 'zustand/middleware';

import { storage } from '~/shared/services/storage';

const mmkvStateStorage: StateStorage = {
  getItem: (key: string) => storage.getString(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => {
    storage.remove(key);
  },
};

// Writes that wait: the newest value per key, written after a quiet period. Reads see the
// waiting value first, and everything waiting is written when the app leaves the foreground.
const waiting = new Map<string, { value: string; timer: ReturnType<typeof setTimeout> }>();

export const flushDelayedWrites = (): void => {
  waiting.forEach(({ value, timer }, key) => {
    clearTimeout(timer);
    mmkvStateStorage.setItem(key, value);
  });
  waiting.clear();
};

let isWatchingAppState = false;

const delayedStorage = (delayMs: number): StateStorage => {
  if (!isWatchingAppState) {
    isWatchingAppState = true;
    AppState.addEventListener('change', state => {
      if (state !== 'active') flushDelayedWrites();
    });
  }
  return {
    getItem: key => waiting.get(key)?.value ?? mmkvStateStorage.getItem(key),
    setItem: (key, value) => {
      const previous = waiting.get(key);
      if (previous) clearTimeout(previous.timer);
      const timer = setTimeout(() => {
        waiting.delete(key);
        mmkvStateStorage.setItem(key, value);
      }, delayMs);
      waiting.set(key, { value, timer });
    },
    removeItem: key => {
      const previous = waiting.get(key);
      if (previous) clearTimeout(previous.timer);
      waiting.delete(key);
      mmkvStateStorage.removeItem(key);
    },
  };
};

// Options for every persisted store: MMKV under `store.<name>`, and a required version with its
// migration. Changing a persisted shape means a new version and a `migrate` step for the old
// one; without it an update would break, for example, a running cooking session.
// `writeDelayMs` keeps the state in memory at once and writes it to the device after that quiet
// period (the editor's «1 second after the last change», forms-sheets-icons.mdc).
export const persistOptions = <State, Persisted = State>(options: {
  name: string;
  version: number;
  migrate: (persisted: unknown, fromVersion: number) => Persisted;
  partialize?: (state: State) => Persisted;
  // How a stored state of the current version joins the defaults. Without it the stored top-level
  // fields replace the defaults whole, so a field added inside a nested object stays missing.
  merge?: (persisted: unknown, current: State) => State;
  writeDelayMs?: number;
}): PersistOptions<State, Persisted> => ({
  name: `store.${options.name}`,
  storage: createJSONStorage<Persisted>(() =>
    options.writeDelayMs ? delayedStorage(options.writeDelayMs) : mmkvStateStorage,
  ),
  version: options.version,
  migrate: options.migrate,
  partialize: options.partialize,
  ...(options.merge ? { merge: options.merge } : {}),
});
