import { storage } from '~/shared/services/storage';

// Ids made on the device. Rows created offline need their final id at once, because the sync
// queue (docs/02-architecture.md, «Синхронізація «спершу на пристрої»») writes them later under
// the same key; the server tables use UUIDs.

const hex = (length: number) =>
  Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16)).join('');

// A version 4 UUID: version digit 4, variant digit 8–b.
export const newUuid = (): string =>
  [
    hex(8),
    hex(4),
    `4${hex(3)}`,
    `${(8 + Math.floor(Math.random() * 4)).toString(16)}${hex(3)}`,
    hex(12),
  ].join('-');

// Short ids for parts inside one recipe (steps, ingredients); unique within the recipe is enough.
export const newLocalId = (prefix: string): string => `${prefix}-${hex(8)}`;

const INSTALL_ID_KEY = 'ids.install';

// Names this installation, not a person: made on first use and kept until the app is removed.
// The `ai` function counts a daily limit per installation with it (plan 5.5). Separate from the
// analytics id, so the server cannot tie analytics to an account.
export const installId = (): string => {
  const stored = storage.getString(INSTALL_ID_KEY);
  if (stored) return stored;
  const created = newUuid();
  storage.set(INSTALL_ID_KEY, created);
  return created;
};
