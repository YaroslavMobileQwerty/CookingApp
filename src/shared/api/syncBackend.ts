import type { SupabaseClient } from '@supabase/supabase-js';

import { thumbPath } from '~/domain/recipe/media';
import type { FieldClock, FieldValues } from '~/domain/sync/merge';
import { resizeForUpload } from '~/shared/services/photoResize';
import type { RowKey, SyncTable } from '~/shared/store/syncQueue';

// What the sync engine needs from the server. The Supabase implementation is below; tests use an
// in-memory one.

export interface RemoteRow {
  key: RowKey;
  values: FieldValues;
  clock: FieldClock;
  // Server time of the last write: the condition for the next one and the pull cursor.
  updatedAt: string;
}

export type WriteResult = { status: 'ok'; updatedAt: string } | { status: 'conflict' };

// The tracks, ingredients and steps of a recipe, as `recipeToRows` makes them.
export interface RecipeParts {
  tracks: unknown[];
  ingredients: unknown[];
  steps: unknown[];
}

// Which rows of a table this device pulls, beyond what row level security already limits. My own
// recipes only (RLS also shows the base and other people's approved ones), and the notebook
// snapshots of my own recipes (a snapshot is readable with its recipe). `embed` joins a parent
// table whose column `eq` names as `<table>.<column>`; the joined columns are not part of the row.
export interface PullScope {
  eq?: Record<string, string>;
  embed?: string;
}

// The tracks, ingredients and steps of several recipes, as read from the server.
export type PartsById = Record<string, RecipeParts>;

export interface SyncBackend {
  read: (table: SyncTable, key: RowKey) => Promise<RemoteRow | null>;
  insert: (
    table: SyncTable,
    key: RowKey,
    values: FieldValues,
    clock: FieldClock,
  ) => Promise<WriteResult>;
  // Writes only if the row still has `expectedUpdatedAt`; otherwise someone wrote in between.
  update: (
    table: SyncTable,
    key: RowKey,
    values: FieldValues,
    clock: FieldClock,
    expectedUpdatedAt: string,
  ) => Promise<WriteResult>;
  replaceParts: (recipeId: string, parts: RecipeParts) => Promise<void>;
  // Rows written after `after` (server time), oldest first.
  pull: (
    table: SyncTable,
    keyColumns: readonly string[],
    after: string | null,
    limit: number,
    scope?: PullScope,
  ) => Promise<RemoteRow[]>;
  // The parts of recipes that arrived from another device.
  readParts: (recipeIds: readonly string[]) => Promise<PartsById>;
  // A photo file on the device to `recipe-media/<path>`. A file that cannot be read any more is
  // a `rejected` failure: trying again will not bring it back.
  uploadPhoto: (localUri: string, path: string) => Promise<void>;
}

// `network`: try again later. `rejected`: the server said no, and the same request will not
// change its mind (row level security, a check constraint, a malformed value).
export class SyncFailure extends Error {
  constructor(
    readonly kind: 'network' | 'rejected',
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'SyncFailure';
  }
}

interface ServerError {
  code?: string;
  message: string;
}

// Postgres answers with a five-character SQLSTATE and PostgREST with `PGRST…`; a request that
// never reached the server has neither.
const SERVER_CODE = /^([0-9A-Z]{5}|PGRST\d+)$/;

export const toSyncFailure = (error: ServerError): SyncFailure =>
  error.code && SERVER_CODE.test(error.code)
    ? new SyncFailure('rejected', error.message, error.code)
    : new SyncFailure('network', error.message, error.code);

const UNIQUE_VIOLATION = '23505';

// Covers, step photos and collection covers (docs/02-architecture.md, «Зберігання в Supabase»).
export const PHOTO_BUCKET = 'recipe-media';

const photoContentType = (path: string): string => {
  if (path.endsWith('.png')) return 'image/png';
  if (path.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
};

// Storage answers with an HTTP status: a 4xx other than a timeout or a rate limit will not change
// on retry (too large, wrong type, policy). No status means the request never got an answer.
const storageFailure = (error: { message: string; status?: unknown; statusCode?: unknown }) => {
  const status = Number(error.status ?? error.statusCode);
  const final =
    Number.isFinite(status) && status >= 400 && status < 500 && ![408, 429].includes(status);
  return new SyncFailure(final ? 'rejected' : 'network', error.message, String(status));
};

// The columns of the joined table named in `eq` (`recipes.author_id` → `author_id`).
const embeddedColumns = (scope: PullScope): string => {
  const prefix = `${scope.embed}.`;
  const columns = Object.keys(scope.eq ?? {})
    .filter(column => column.startsWith(prefix))
    .map(column => column.slice(prefix.length));
  return columns.length > 0 ? columns.join(',') : 'id';
};

const BOOKKEEPING = ['field_clock', 'updated_at'];

const toRemoteRow = (
  row: Record<string, unknown>,
  keyColumns: readonly string[],
  skip: readonly string[] = [],
): RemoteRow => {
  const values: FieldValues = {};
  const key: RowKey = {};
  Object.entries(row).forEach(([column, value]) => {
    if (keyColumns.includes(column)) key[column] = String(value);
    else if (!BOOKKEEPING.includes(column) && !skip.includes(column)) values[column] = value;
  });
  return {
    key,
    values,
    clock: (row.field_clock ?? {}) as FieldClock,
    updatedAt: String(row.updated_at),
  };
};

// The Supabase implementation. Table names arrive at run time, which the generated types cannot
// follow, so the client is used untyped here and only here; RLS still guards every request.
export const createSupabaseBackend = (
  typed: SupabaseClient<never> | SupabaseClient,
): SyncBackend => {
  const db = typed as unknown as SupabaseClient;
  return {
    read: async (table, key) => {
      const { data, error } = await db.from(table).select('*').match(key).maybeSingle();
      if (error) throw toSyncFailure(error);
      return data ? toRemoteRow(data, Object.keys(key)) : null;
    },
    insert: async (table, key, values, clock) => {
      const { data, error } = await db
        .from(table)
        .insert({ ...values, ...key, field_clock: clock })
        .select('updated_at')
        .single();
      if (error?.code === UNIQUE_VIOLATION) return { status: 'conflict' };
      if (error) throw toSyncFailure(error);
      return { status: 'ok', updatedAt: String(data.updated_at) };
    },
    update: async (table, key, values, clock, expectedUpdatedAt) => {
      const { data, error } = await db
        .from(table)
        .update({ ...values, field_clock: clock })
        .match(key)
        .eq('updated_at', expectedUpdatedAt)
        .select('updated_at');
      if (error) throw toSyncFailure(error);
      const [written] = data;
      return written
        ? { status: 'ok', updatedAt: String(written.updated_at) }
        : { status: 'conflict' };
    },
    replaceParts: async (recipeId, parts) => {
      const { error } = await db.rpc('replace_recipe_parts', {
        target: recipeId,
        tracks: parts.tracks,
        ingredients: parts.ingredients,
        steps: parts.steps,
      });
      if (error) throw toSyncFailure(error);
    },
    pull: async (table, keyColumns, after, limit, scope = {}) => {
      const embedded = scope.embed ? [scope.embed] : [];
      let query = db
        .from(table)
        .select(scope.embed ? `*, ${scope.embed}!inner(${embeddedColumns(scope)})` : '*')
        .order('updated_at', { ascending: true })
        .limit(limit);
      Object.entries(scope.eq ?? {}).forEach(([column, value]) => {
        query = query.eq(column, value);
      });
      if (after) query = query.gt('updated_at', after);
      const { data, error } = await query;
      if (error) throw toSyncFailure(error);
      return (data as unknown as Record<string, unknown>[]).map(row =>
        toRemoteRow(row, keyColumns, embedded),
      );
    },
    readParts: async recipeIds => {
      if (recipeIds.length === 0) return {};
      const ids = [...recipeIds];
      const [tracks, ingredients, steps] = await Promise.all([
        db.from('recipe_tracks').select('*').in('recipe_id', ids),
        db.from('recipe_ingredients').select('*').in('recipe_id', ids),
        db.from('recipe_steps').select('*').in('recipe_id', ids),
      ]);
      const failed = [tracks, ingredients, steps].find(result => result.error)?.error;
      if (failed) throw toSyncFailure(failed);
      const byId: PartsById = Object.fromEntries(
        ids.map(id => [id, { tracks: [], ingredients: [], steps: [] }]),
      );
      const add = (kind: keyof RecipeParts, rows: Record<string, unknown>[] | null) =>
        (rows ?? []).forEach(row => byId[String(row.recipe_id)]?.[kind].push(row));
      add('tracks', tracks.data);
      add('ingredients', ingredients.data);
      add('steps', steps.data);
      return byId;
    },
    // The photo goes shrunk, with its small copy for cards in `thumb/` (photoResize). A file that
    // cannot be shrunk goes as it is, and is shown whole in cards too.
    uploadPhoto: async (localUri, path) => {
      const resized = await resizeForUpload(localUri);
      let body: ArrayBuffer;
      try {
        body = await (await fetch(resized?.photo ?? localUri)).arrayBuffer();
      } catch (error) {
        throw new SyncFailure('rejected', `Photo file is gone: ${String(error)}`);
      }
      const contentType = resized ? 'image/jpeg' : photoContentType(path);
      const { error } = await db.storage
        .from(PHOTO_BUCKET)
        .upload(path, body, { contentType, upsert: true });
      if (error) throw storageFailure(error);
      if (!resized) return;
      try {
        const thumb = await (await fetch(resized.thumb)).arrayBuffer();
        await db.storage
          .from(PHOTO_BUCKET)
          .upload(thumbPath(path), thumb, { contentType: 'image/jpeg', upsert: true });
      } catch {
        // Without its copy the photo is shown whole.
      }
    },
  };
};
