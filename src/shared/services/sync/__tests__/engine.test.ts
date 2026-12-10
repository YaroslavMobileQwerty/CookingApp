import type { FieldClock, FieldValues } from '~/domain/sync/merge';
import {
  type RecipeParts,
  type RemoteRow,
  SyncFailure,
  type SyncBackend,
  toSyncFailure,
} from '~/shared/api/syncBackend';
import {
  mergeRemote,
  PARTS_FIELD,
  pullTable,
  pushChange,
  pushQueue,
  type QueueAccess,
} from '~/shared/services/sync/engine';
import {
  type QueuedChange,
  queueEntryId,
  type RowKey,
  type SyncTable,
} from '~/shared/store/syncQueue';

// A server with the behaviour the engine relies on: server time on every write, conditional
// updates, unique keys. `interfere` runs once before the next write, as another device would.
const createServer = () => {
  const rows = new Map<string, RemoteRow & { table: SyncTable }>();
  const parts = new Map<string, RecipeParts>();
  let tick = 0;
  let interfere: (() => void) | null = null;
  const now = () => {
    tick += 1;
    return `2026-12-06T12:00:${String(tick).padStart(2, '0')}.000Z`;
  };
  const beforeWrite = () => {
    const run = interfere;
    interfere = null;
    run?.();
  };
  const id = (table: SyncTable, key: RowKey) => queueEntryId(table, key);

  const backend: SyncBackend = {
    read: async (table, key) => {
      const row = rows.get(id(table, key));
      return row
        ? {
            key: row.key,
            values: { ...row.values },
            clock: { ...row.clock },
            updatedAt: row.updatedAt,
          }
        : null;
    },
    insert: async (table, key, values, clock) => {
      beforeWrite();
      if (rows.has(id(table, key))) return { status: 'conflict' };
      const updatedAt = now();
      rows.set(id(table, key), {
        table,
        key,
        values: { ...values },
        clock: { ...clock },
        updatedAt,
      });
      return { status: 'ok', updatedAt };
    },
    update: async (table, key, values, clock, expectedUpdatedAt) => {
      beforeWrite();
      const row = rows.get(id(table, key));
      if (!row || row.updatedAt !== expectedUpdatedAt) return { status: 'conflict' };
      row.values = { ...row.values, ...values };
      row.clock = { ...clock };
      row.updatedAt = now();
      return { status: 'ok', updatedAt: row.updatedAt };
    },
    // As `replace_recipe_parts` does, writing the parts touches the recipe row as well.
    replaceParts: async (recipeId, next) => {
      parts.set(recipeId, next);
      const row = rows.get(id('recipes', { id: recipeId }));
      if (row) row.updatedAt = now();
    },
    pull: async (table, _keyColumns, after, limit) =>
      [...rows.values()]
        .filter(row => row.table === table && (after === null || row.updatedAt > after))
        .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
        .slice(0, limit),
    readParts: async recipeIds => {
      const found: Record<string, RecipeParts> = {};
      recipeIds.forEach(recipeId => {
        const stored = parts.get(recipeId);
        if (stored) found[recipeId] = stored;
      });
      return found;
    },
    uploadPhoto: async () => undefined,
  };

  return {
    backend,
    rows,
    parts,
    row: (table: SyncTable, key: RowKey) => rows.get(id(table, key)),
    interfereOnce: (run: () => void) => {
      interfere = run;
    },
    write: (table: SyncTable, key: RowKey, values: FieldValues, clock: FieldClock) => {
      const updatedAt = now();
      const existing = rows.get(id(table, key));
      rows.set(id(table, key), {
        table,
        key,
        values: { ...existing?.values, ...values },
        clock: { ...existing?.clock, ...clock },
        updatedAt,
      });
    },
  };
};

const change = (table: SyncTable, key: RowKey, values: FieldValues, at: number): QueuedChange => ({
  id: queueEntryId(table, key),
  table,
  key,
  attempts: 0,
  values,
  clock: Object.fromEntries(Object.keys(values).map(field => [field, at])),
});

const queueOf = (initial: QueuedChange[]) => {
  let entries = [...initial];
  const access: QueueAccess = {
    entries: () => entries,
    remove: removed => {
      entries = entries.filter(entry => entry.id !== removed);
    },
    markAttempt: marked => {
      entries = entries.map(entry =>
        entry.id === marked ? { ...entry, attempts: entry.attempts + 1 } : entry,
      );
    },
  };
  return { access, entries: () => entries };
};

const RECIPE = { id: 'recipe-1' };
const RECIPE_FIELDS = { author_id: 'user-1', title: 'Борщ', servings: 4, locale: 'uk' };

describe('pushChange', () => {
  it('creates a row written offline once the network is back', async () => {
    const server = createServer();

    await expect(
      pushChange(change('notes', { id: 'n1' }, { text: 'Більше солі' }, 100), server.backend),
    ).resolves.toBe('sent');
    expect(server.row('notes', { id: 'n1' })).toMatchObject({
      values: { text: 'Більше солі' },
      clock: { text: 100 },
    });
  });

  it('keeps edits of different fields from two devices of one account', async () => {
    const server = createServer();
    server.write('recipes', RECIPE, RECIPE_FIELDS, { title: 10, servings: 10 });

    // Phone changed the title offline at 100; the tablet changed servings at 200 and synced first.
    const phone = change('recipes', RECIPE, { title: 'Борщ зелений' }, 100);
    await pushChange(change('recipes', RECIPE, { servings: 6 }, 200), server.backend);
    await pushChange(phone, server.backend);

    expect(server.row('recipes', RECIPE)?.values).toMatchObject({
      title: 'Борщ зелений',
      servings: 6,
    });
  });

  it('lets the newer edit of one field win even when it arrives first', async () => {
    const server = createServer();
    server.write('recipes', RECIPE, RECIPE_FIELDS, { title: 10 });

    await pushChange(change('recipes', RECIPE, { title: 'Новіша' }, 300), server.backend);
    await expect(
      pushChange(change('recipes', RECIPE, { title: 'Старіша' }, 200), server.backend),
    ).resolves.toBe('sent');

    expect(server.row('recipes', RECIPE)?.values.title).toBe('Новіша');
  });

  it('reads again when another device writes between the read and the write', async () => {
    const server = createServer();
    server.write('recipes', RECIPE, RECIPE_FIELDS, { title: 10, servings: 10 });
    server.interfereOnce(() => server.write('recipes', RECIPE, { servings: 8 }, { servings: 500 }));

    await expect(
      pushChange(change('recipes', RECIPE, { title: 'Борщ зелений' }, 100), server.backend),
    ).resolves.toBe('sent');
    expect(server.row('recipes', RECIPE)?.values).toMatchObject({
      title: 'Борщ зелений',
      servings: 8,
    });
    expect(server.row('recipes', RECIPE)?.clock).toMatchObject({ title: 100, servings: 500 });
  });

  it('replaces the parts of a recipe and only then records their clock', async () => {
    const server = createServer();
    const parts: RecipeParts = { tracks: [{ id: 't1' }], ingredients: [], steps: [{ id: 's1' }] };

    // Sent at the first try, though writing the parts moved the row's time.
    await expect(
      pushChange(
        change('recipes', RECIPE, { ...RECIPE_FIELDS, [PARTS_FIELD]: parts }, 100),
        server.backend,
      ),
    ).resolves.toBe('sent');
    expect(server.parts.get('recipe-1')).toEqual(parts);
  });

  it('keeps the recipe row without the parts field', async () => {
    const server = createServer();
    const parts: RecipeParts = { tracks: [{ id: 't1' }], ingredients: [], steps: [{ id: 's1' }] };

    await pushChange(
      change('recipes', RECIPE, { ...RECIPE_FIELDS, [PARTS_FIELD]: parts }, 100),
      server.backend,
    );

    expect(server.parts.get('recipe-1')).toEqual(parts);
    expect(server.row('recipes', RECIPE)?.values).not.toHaveProperty(PARTS_FIELD);
    expect(server.row('recipes', RECIPE)?.clock[PARTS_FIELD]).toBe(100);
  });

  it('writes the parts again when the first try failed after the row', async () => {
    const server = createServer();
    const parts: RecipeParts = { tracks: [], ingredients: [], steps: [] };
    const replaceParts = jest
      .spyOn(server.backend, 'replaceParts')
      .mockRejectedValueOnce(new SyncFailure('network', 'offline'));
    const edit = change('recipes', RECIPE, { ...RECIPE_FIELDS, [PARTS_FIELD]: parts }, 100);

    await expect(pushChange(edit, server.backend)).rejects.toThrow('offline');
    expect(server.row('recipes', RECIPE)?.clock[PARTS_FIELD]).toBeUndefined();

    await expect(pushChange(edit, server.backend)).resolves.toBe('sent');
    expect(replaceParts).toHaveBeenCalledTimes(2);
    expect(server.row('recipes', RECIPE)?.clock[PARTS_FIELD]).toBe(100);
  });
});

describe('pushQueue', () => {
  it('sends everything and empties the queue', async () => {
    const server = createServer();
    const queue = queueOf([
      change('notes', { id: 'n1' }, { text: 'a' }, 1),
      change('collections', { id: 'c1' }, { name: 'Супи' }, 2),
    ]);

    const onSent = jest.fn();
    await expect(pushQueue(queue.access, server.backend, jest.fn(), onSent)).resolves.toEqual({
      sent: 2,
      rejected: 0,
      stoppedOffline: false,
    });
    expect(queue.entries()).toEqual([]);
    expect(onSent.mock.calls.map(([sent]) => sent.key)).toEqual([{ id: 'n1' }, { id: 'c1' }]);
  });

  it('stops when the network goes away and keeps the rest for later', async () => {
    const server = createServer();
    jest
      .spyOn(server.backend, 'read')
      .mockRejectedValueOnce(toSyncFailure({ message: 'Network request failed' }));
    const queue = queueOf([
      change('notes', { id: 'n1' }, { text: 'a' }, 1),
      change('notes', { id: 'n2' }, { text: 'b' }, 2),
    ]);

    const summary = await pushQueue(queue.access, server.backend, jest.fn());

    expect(summary).toEqual({ sent: 0, rejected: 0, stoppedOffline: true });
    expect(queue.entries().map(entry => [entry.id, entry.attempts])).toEqual([
      ['notes:id=n1', 1],
      ['notes:id=n2', 0],
    ]);
  });

  it('drops and reports a change the server refuses, and goes on', async () => {
    const server = createServer();
    jest
      .spyOn(server.backend, 'insert')
      .mockRejectedValueOnce(toSyncFailure({ code: '42501', message: 'row-level security' }));
    const onRejected = jest.fn();
    const queue = queueOf([
      change('notes', { id: 'n1' }, { text: 'a' }, 1),
      change('notes', { id: 'n2' }, { text: 'b' }, 2),
    ]);

    const summary = await pushQueue(queue.access, server.backend, onRejected);

    expect(summary).toEqual({ sent: 1, rejected: 1, stoppedOffline: false });
    expect(onRejected).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'notes:id=n1' }),
      expect.objectContaining({ kind: 'rejected', code: '42501' }),
    );
    expect(queue.entries()).toEqual([]);
  });
});

describe('pullTable', () => {
  it('hands over rows written since the cursor and moves the cursor', async () => {
    const server = createServer();
    server.write('notes', { id: 'n1' }, { text: 'a' }, { text: 1 });
    server.write('notes', { id: 'n2' }, { text: 'b' }, { text: 2 });
    let cursor: string | null = null;
    const received: string[] = [];
    const cursorAccess = { get: () => cursor, set: (value: string) => (cursor = value) };

    await pullTable('notes', server.backend, cursorAccess, rows =>
      received.push(...rows.map(row => row.key.id ?? '')),
    );
    server.write('notes', { id: 'n3' }, { text: 'c' }, { text: 3 });
    await pullTable('notes', server.backend, cursorAccess, rows =>
      received.push(...rows.map(row => row.key.id ?? '')),
    );

    expect(received).toEqual(['n1', 'n2', 'n3']);
  });

  it('2.6 · passes the scope and moves the cursor only after an async merge finished', async () => {
    const server = createServer();
    server.write('recipes', { id: 'r1' }, { title: 'Борщ' }, { title: 1 });
    const pull = jest.spyOn(server.backend, 'pull');
    let cursor: string | null = null;
    const seenAtMerge: (string | null)[] = [];

    await pullTable(
      'recipes',
      server.backend,
      { get: () => cursor, set: value => (cursor = value) },
      async () => {
        await Promise.resolve();
        seenAtMerge.push(cursor);
      },
      { eq: { author_id: 'u1' } },
    );

    expect(pull).toHaveBeenCalledWith('recipes', ['id'], null, 200, { eq: { author_id: 'u1' } });
    expect(seenAtMerge).toEqual([null]);
    expect(cursor).not.toBeNull();
  });
});

describe('pushQueue · prepare', () => {
  it('2.6 · sends what `prepare` returns and keeps the queued change as the device made it', async () => {
    const server = createServer();
    const original = change('collections', { id: 'c1' }, { cover: { file: 'file:///a.jpg' } }, 1);
    const queue = queueOf([original]);
    const onSent = jest.fn();

    await pushQueue(queue.access, server.backend, jest.fn(), onSent, async queued => ({
      ...queued,
      values: { cover: { file: 'u1/collections/c1/x.jpg' } },
    }));

    expect(server.row('collections', { id: 'c1' })?.values).toEqual({
      cover: { file: 'u1/collections/c1/x.jpg' },
    });
    expect(onSent).toHaveBeenCalledWith(original);
  });

  it('2.6 · stops for the network when `prepare` cannot upload a photo', async () => {
    const server = createServer();
    const queue = queueOf([change('notes', { id: 'n1' }, { text: 'a' }, 1)]);

    const summary = await pushQueue(queue.access, server.backend, jest.fn(), undefined, () =>
      Promise.reject(new SyncFailure('network', 'offline')),
    );

    expect(summary.stoppedOffline).toBe(true);
    expect(queue.entries()).toHaveLength(1);
  });
});

describe('mergeRemote', () => {
  it('keeps a local field that still waits in the queue with a newer clock', () => {
    const remote: RemoteRow = {
      key: { id: 'n1' },
      values: { text: 'з планшета', target_kind: 'recipe' },
      clock: { text: 100, target_kind: 100 },
      updatedAt: 'x',
    };

    expect(mergeRemote(remote, change('notes', { id: 'n1' }, { text: 'з телефона' }, 200))).toEqual(
      {
        text: 'з телефона',
        target_kind: 'recipe',
      },
    );
    expect(mergeRemote(remote, undefined)).toEqual(remote.values);
  });
});

describe('toSyncFailure', () => {
  it('tells a refusal from a lost connection', () => {
    expect(toSyncFailure({ code: '23514', message: 'check' }).kind).toBe('rejected');
    expect(toSyncFailure({ code: 'PGRST116', message: 'no rows' }).kind).toBe('rejected');
    expect(toSyncFailure({ message: 'TypeError: Network request failed' }).kind).toBe('network');
  });
});
