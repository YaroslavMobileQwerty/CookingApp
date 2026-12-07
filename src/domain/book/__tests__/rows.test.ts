import {
  applyMembership,
  applyNotes,
  collectionFromRow,
  coverFromValue,
  membershipFromRow,
  noteFromRow,
  savedFromRow,
} from '~/domain/book/rows';
import type { Collection } from '~/domain/book/types';
import type { NotebookNote } from '~/domain/notebook/types';

const collection = (recipeIds: string[], extra: Partial<Collection> = {}): Collection => ({
  id: 'c1',
  name: 'Свята',
  recipeIds,
  createdAt: 1,
  ...extra,
});

describe('savedFromRow', () => {
  it('reads a saved and a removed recipe', () => {
    expect(savedFromRow({ saved_at: '2026-12-06T10:00:00.000Z', deleted_at: null })).toEqual({
      kind: 'saved',
      savedAt: Date.parse('2026-12-06T10:00:00.000Z'),
    });
    expect(savedFromRow({ deleted_at: '2026-12-06T11:00:00Z' })).toEqual({ kind: 'deleted' });
  });
});

describe('collectionFromRow', () => {
  it('keeps the recipes already on the device and reads the cover', () => {
    const outcome = collectionFromRow(
      'c1',
      { name: ' Вечері ', created_at: '2026-12-06T10:00:00Z', cover: { recipeId: 'r2' } },
      collection(['r1', 'r2']),
    );

    expect(outcome).toEqual({
      kind: 'collection',
      collection: {
        id: 'c1',
        name: 'Вечері',
        recipeIds: ['r1', 'r2'],
        cover: { kind: 'recipe', recipeId: 'r2' },
        createdAt: Date.parse('2026-12-06T10:00:00Z'),
      },
    });
  });

  it('starts a new collection empty, drops a nameless one, reads a delete', () => {
    expect(collectionFromRow('c2', { name: 'Нова', created_at: null }, undefined)).toMatchObject({
      collection: { recipeIds: [], createdAt: 0 },
    });
    expect(collectionFromRow('c3', { name: ' ' }, undefined)).toBeNull();
    expect(collectionFromRow('c1', { deleted_at: 'x' }, collection([]))).toEqual({
      kind: 'deleted',
    });
  });

  it('П10 · shows a stored cover photo as the device file it was picked from', () => {
    expect(coverFromValue({ file: 'u1/collections/c1/p.jpg' }, () => 'file:///a.jpg')).toEqual({
      kind: 'photo',
      uri: 'file:///a.jpg',
    });
    expect(coverFromValue(null)).toBeUndefined();
  });
});

describe('applyMembership', () => {
  it('orders by position, adds and removes recipes', () => {
    const next = applyMembership(collection(['r1', 'r2', 'r3']), [
      membershipFromRow('r3', { position: 0, deleted_at: null }),
      membershipFromRow('r1', { position: 1, deleted_at: null }),
      membershipFromRow('r2', { deleted_at: 'x' }),
      membershipFromRow('r4', { position: 2, deleted_at: null }),
    ]);

    expect(next.recipeIds).toEqual(['r3', 'r1', 'r4']);
  });

  it('drops a recipe cover whose recipe left', () => {
    const next = applyMembership(
      collection(['r1', 'r2'], { cover: { kind: 'recipe', recipeId: 'r2' } }),
      [membershipFromRow('r2', { deleted_at: 'x' })],
    );

    expect(next.cover).toBeUndefined();
  });
});

describe('notes', () => {
  const note = (id: string, createdAt: number): NotebookNote => ({
    id,
    recipeId: 'copy',
    target: { kind: 'step', id: 's1' },
    text: id,
    createdAt,
  });

  it('reads a note row', () => {
    expect(
      noteFromRow('n1', {
        recipe_id: 'copy',
        target_kind: 'ingredient',
        target_id: 'i1',
        text: 'Менше солі',
        created_at: '2026-12-06T10:00:00Z',
      }),
    ).toEqual({
      kind: 'note',
      note: {
        id: 'n1',
        recipeId: 'copy',
        target: { kind: 'ingredient', id: 'i1' },
        text: 'Менше солі',
        createdAt: Date.parse('2026-12-06T10:00:00Z'),
      },
    });
    expect(
      noteFromRow('n2', { recipe_id: 'copy', target_kind: 'recipe', text: 'Так' }),
    ).toMatchObject({
      note: { target: { kind: 'recipe' } },
    });
    expect(noteFromRow('n3', { recipe_id: 'copy', target_kind: 'oops', text: 'x' })).toBeNull();
  });

  it('adds, changes and removes notes, ordered by time', () => {
    const notes = applyNotes(
      [note('a', 1), note('b', 2)],
      [
        { kind: 'deleted', id: 'a', recipeId: 'copy' },
        { kind: 'note', note: { ...note('b', 2), text: 'нове' } },
        { kind: 'note', note: note('c', 0) },
      ],
    );

    expect(notes.map(item => [item.id, item.text])).toEqual([
      ['c', 'c'],
      ['b', 'нове'],
    ]);
  });
});
