// Last-write-wins per field (docs/02-architecture.md, «Синхронізація «спершу на пристрої»»).
// Every field carries the time a device last changed it; when two versions of a row meet, each
// field keeps the newer value. Pure functions: the sync service and the stores call them.

export type FieldValues = Record<string, unknown>;

// For every field, when it was last changed on a device (ms since epoch).
export type FieldClock = Record<string, number>;

export interface Changes {
  values: FieldValues;
  clock: FieldClock;
}

export interface MergeRules {
  // Fields that once true stay true whichever device is newer: a shopping item checked on either
  // device stays checked.
  sticky?: readonly string[];
}

export interface MergeResult {
  // The row after the merge: every field of both sides.
  values: FieldValues;
  clock: FieldClock;
  // Local fields that beat the remote ones: what has to be written to the server.
  localWins: string[];
}

const clockOf = (clock: FieldClock, field: string) => clock[field] ?? 0;

// One field of two sides. A tie keeps the remote value, so every device settles on the same one.
const localBeats = (field: string, local: Changes, remote: Changes, rules: MergeRules) => {
  if (rules.sticky?.includes(field)) {
    if (remote.values[field] === true) return false;
    if (local.values[field] === true) return true;
  }
  return clockOf(local.clock, field) > clockOf(remote.clock, field);
};

// Local changes against the row on the server (null when the server has none yet).
export const mergeChanges = (
  local: Changes,
  remote: Changes | null,
  rules: MergeRules = {},
): MergeResult => {
  if (!remote) {
    return {
      values: { ...local.values },
      clock: { ...local.clock },
      localWins: Object.keys(local.values),
    };
  }
  const values: FieldValues = { ...remote.values };
  const clock: FieldClock = { ...remote.clock };
  const localWins: string[] = [];
  Object.keys(local.values).forEach(field => {
    if (!localBeats(field, local, remote, rules)) return;
    values[field] = local.values[field];
    clock[field] = Math.max(clockOf(local.clock, field), clockOf(remote.clock, field));
    localWins.push(field);
  });
  return { values, clock, localWins };
};

// Two pending changes of the same row become one: per field, the newer stays.
export const combineChanges = (older: Changes, newer: Changes): Changes => {
  const values: FieldValues = { ...older.values };
  const clock: FieldClock = { ...older.clock };
  Object.keys(newer.values).forEach(field => {
    if (clockOf(newer.clock, field) < clockOf(older.clock, field)) return;
    values[field] = newer.values[field];
    clock[field] = clockOf(newer.clock, field);
  });
  return { values, clock };
};

// Changes made at one moment: every field gets the same clock.
export const changesAt = (values: FieldValues, now: number): Changes => ({
  values,
  clock: Object.fromEntries(Object.keys(values).map(field => [field, now])),
});
