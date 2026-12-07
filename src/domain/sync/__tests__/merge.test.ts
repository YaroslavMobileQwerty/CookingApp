import { changesAt, combineChanges, mergeChanges } from '~/domain/sync/merge';

describe('mergeChanges', () => {
  it('writes every local field when the server has no row yet', () => {
    const local = changesAt({ title: 'Борщ', servings: 4 }, 100);

    expect(mergeChanges(local, null)).toEqual({
      values: { title: 'Борщ', servings: 4 },
      clock: { title: 100, servings: 100 },
      localWins: ['title', 'servings'],
    });
  });

  it('keeps edits of different fields made on two devices', () => {
    const remote = { values: { title: 'Борщ', servings: 6 }, clock: { title: 100, servings: 300 } };
    const local = changesAt({ title: 'Борщ зелений' }, 200);

    expect(mergeChanges(local, remote)).toEqual({
      values: { title: 'Борщ зелений', servings: 6 },
      clock: { title: 200, servings: 300 },
      localWins: ['title'],
    });
  });

  it('lets the newer edit of the same field win, whichever arrives last', () => {
    const remote = { values: { title: 'Новіша' }, clock: { title: 300 } };
    const local = changesAt({ title: 'Старіша' }, 200);

    expect(mergeChanges(local, remote)).toMatchObject({
      values: { title: 'Новіша' },
      localWins: [],
    });
  });

  it('settles a tie on the remote value', () => {
    const remote = { values: { title: 'Сервер' }, clock: { title: 200 } };

    expect(mergeChanges(changesAt({ title: 'Пристрій' }, 200), remote).localWins).toEqual([]);
  });

  it('treats a delete as a field like any other', () => {
    const remote = { values: { text: 'Більше солі', deleted_at: null }, clock: { text: 100 } };
    const local = changesAt({ deleted_at: '2026-12-06T10:00:00Z' }, 150);

    expect(mergeChanges(local, remote).values).toEqual({
      text: 'Більше солі',
      deleted_at: '2026-12-06T10:00:00Z',
    });
  });

  it('keeps a sticky field true even against a newer false', () => {
    const rules = { sticky: ['checked'] };
    const checkedRemote = { values: { checked: true }, clock: { checked: 100 } };
    const checkedLocal = changesAt({ checked: true }, 100);

    expect(mergeChanges(changesAt({ checked: false }, 500), checkedRemote, rules)).toMatchObject({
      values: { checked: true },
      localWins: [],
    });
    expect(
      mergeChanges(checkedLocal, { values: { checked: false }, clock: { checked: 900 } }, rules),
    ).toMatchObject({ values: { checked: true }, localWins: ['checked'] });
  });
});

describe('combineChanges', () => {
  it('keeps the newer value of every field', () => {
    const older = { values: { title: 'A', servings: 2 }, clock: { title: 100, servings: 100 } };
    const newer = { values: { title: 'B' }, clock: { title: 200 } };

    expect(combineChanges(older, newer)).toEqual({
      values: { title: 'B', servings: 2 },
      clock: { title: 200, servings: 100 },
    });
  });

  it('does not let an older change overwrite a newer one', () => {
    const pending = { values: { title: 'Нова' }, clock: { title: 300 } };

    expect(combineChanges(pending, changesAt({ title: 'Стара' }, 200)).values.title).toBe('Нова');
  });
});
