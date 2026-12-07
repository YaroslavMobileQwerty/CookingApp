import type { NotebookNote } from '~/domain/notebook/types';

import type { Collection, CollectionCover } from './types';

// Rows of the book another device wrote (`saved_recipes`, `collections`, `collection_recipes`,
// `notes`), as the device keeps them (plan 2.6; docs/02-architecture.md, «Синхронізація «спершу
// на пристрої»»). The values are already merged with this device's pending changes. A row the app
// cannot read is dropped (null), never kept half-built.

type Values = Readonly<Record<string, unknown>>;

const timeOf = (value: unknown): number | null => {
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : null;
};

// Saved recipes ----------------------------------------------------------------------------------

export type SavedOutcome = { kind: 'deleted' } | { kind: 'saved'; savedAt: number };

export const savedFromRow = (values: Values): SavedOutcome =>
  values.deleted_at
    ? { kind: 'deleted' }
    : { kind: 'saved', savedAt: timeOf(values.saved_at) ?? 0 };

// Collections ------------------------------------------------------------------------------------

// `{ recipeId }` or `{ file }` (`services/book`), null for «the first recipe». A stored file is
// shown as `photoFile` says (the device's own copy when it was picked here).
export const coverFromValue = (
  value: unknown,
  photoFile: (file: string) => string = file => file,
): CollectionCover | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const { recipeId, file } = value as Record<string, unknown>;
  if (typeof recipeId === 'string') return { kind: 'recipe', recipeId };
  if (typeof file === 'string') return { kind: 'photo', uri: photoFile(file) };
  return undefined;
};

export type CollectionOutcome =
  { kind: 'deleted' } | { kind: 'collection'; collection: Collection } | null;

// The recipes and their order come from `collection_recipes`; a collection new to this device
// starts empty.
export const collectionFromRow = (
  id: string,
  values: Values,
  existing: Collection | undefined,
  photoFile?: (file: string) => string,
): CollectionOutcome => {
  if (values.deleted_at) return { kind: 'deleted' };
  const name = typeof values.name === 'string' ? values.name.trim() : '';
  if (!name) return null;
  const cover = coverFromValue(values.cover, photoFile);
  return {
    kind: 'collection',
    collection: {
      id,
      name,
      recipeIds: existing?.recipeIds ?? [],
      ...(cover ? { cover } : {}),
      createdAt: timeOf(values.created_at) ?? existing?.createdAt ?? 0,
    },
  };
};

export interface MembershipChange {
  recipeId: string;
  // Null when the recipe left the collection.
  position: number | null;
}

export const membershipFromRow = (recipeId: string, values: Values): MembershipChange => ({
  recipeId,
  position: values.deleted_at
    ? null
    : typeof values.position === 'number' && Number.isFinite(values.position)
      ? values.position
      : 0,
});

// A collection after rows of its recipes arrived. Recipes the rows do not mention keep their
// place; equal positions keep the order the device had.
export const applyMembership = (
  collection: Collection,
  changes: readonly MembershipChange[],
): Collection => {
  const positions = new Map<string, number>(
    collection.recipeIds.map((recipeId, index) => [recipeId, index]),
  );
  changes.forEach(({ recipeId, position }) => {
    if (position === null) positions.delete(recipeId);
    else positions.set(recipeId, position);
  });
  const order = new Map(collection.recipeIds.map((recipeId, index) => [recipeId, index]));
  const recipeIds = [...positions.keys()].sort(
    (a, b) =>
      (positions.get(a) ?? 0) - (positions.get(b) ?? 0) ||
      (order.get(a) ?? Infinity) - (order.get(b) ?? Infinity),
  );
  const cover =
    collection.cover?.kind === 'recipe' && !positions.has(collection.cover.recipeId)
      ? undefined
      : collection.cover;
  const { cover: _cover, ...rest } = collection;
  return { ...rest, recipeIds, ...(cover ? { cover } : {}) };
};

// Notes of a rewritten recipe --------------------------------------------------------------------

const NOTE_TARGETS = ['recipe', 'ingredient', 'step'] as const;
type NoteTargetKind = (typeof NOTE_TARGETS)[number];

const isNoteTarget = (value: unknown): value is NoteTargetKind =>
  typeof value === 'string' && (NOTE_TARGETS as readonly string[]).includes(value);

export type NoteOutcome =
  | { kind: 'deleted'; id: string; recipeId: string | null }
  | { kind: 'note'; note: NotebookNote }
  | null;

export const noteFromRow = (id: string, values: Values): NoteOutcome => {
  const recipeId = typeof values.recipe_id === 'string' ? values.recipe_id : null;
  if (values.deleted_at) return { kind: 'deleted', id, recipeId };
  const { target_kind: targetKind, target_id: targetId, text } = values;
  if (!recipeId || !isNoteTarget(targetKind) || typeof text !== 'string' || !text.trim()) {
    return null;
  }
  return {
    kind: 'note',
    note: {
      id,
      recipeId,
      target:
        targetKind === 'recipe' || typeof targetId !== 'string'
          ? { kind: targetKind }
          : { kind: targetKind, id: targetId },
      text,
      createdAt: timeOf(values.created_at) ?? 0,
    },
  };
};

// The notes of one recipe after rows arrived: a new or changed note in its place by time, a
// deleted one gone.
export const applyNotes = (
  notes: readonly NotebookNote[],
  outcomes: readonly Exclude<NoteOutcome, null>[],
): NotebookNote[] => {
  const byId = new Map(notes.map(note => [note.id, note]));
  outcomes.forEach(outcome => {
    if (outcome.kind === 'deleted') byId.delete(outcome.id);
    else byId.set(outcome.note.id, outcome.note);
  });
  return [...byId.values()].sort((a, b) => a.createdAt - b.createdAt);
};
