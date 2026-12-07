import type { HistoryEntry } from '~/domain/book/history';
import { historyFromRow, historyRowValues } from '~/domain/book/historyRows';

const ENTRY: HistoryEntry = {
  id: 's1:r1',
  sessionId: 's1',
  recipeId: 'r1',
  title: 'Борщ',
  servings: 4,
  cookedAt: Date.parse('2026-12-07T18:00:00.000Z'),
  elapsedSec: 3600,
  rating: 4,
  photo: { uri: 'file:///dish.jpg', caption: 'Вийшло', isPublic: true },
};

describe('Т94 · history rows', () => {
  it('turns an entry into a row and back', () => {
    const values = historyRowValues(ENTRY);

    expect(values).toEqual({
      session_id: 's1',
      recipe_id: 'r1',
      title: 'Борщ',
      servings: 4,
      cooked_at: '2026-12-07T18:00:00.000Z',
      elapsed_sec: 3600,
      rating: 4,
      photo: { file: 'file:///dish.jpg', caption: 'Вийшло', isPublic: true },
      deleted_at: null,
    });
    expect(historyFromRow('s1:r1', values)).toEqual({ kind: 'entry', entry: ENTRY });
  });

  it('writes null for no rating and no photo, and reads them back as absent', () => {
    const { rating: _rating, photo: _photo, ...plain } = ENTRY;
    const values = historyRowValues(plain);

    expect(values).toMatchObject({ rating: null, photo: null });
    expect(historyFromRow('s1:r1', values)).toEqual({ kind: 'entry', entry: plain });
  });

  it('shows a stored photo as `photoFile` says', () => {
    const values = { ...historyRowValues(ENTRY), photo: { file: 'u1/history/p1.jpg' } };

    const outcome = historyFromRow('s1:r1', values, file => `signed:${file}`);

    expect(outcome?.kind === 'entry' && outcome.entry.photo).toEqual({
      uri: 'signed:u1/history/p1.jpg',
      caption: '',
      isPublic: false,
    });
  });

  it('reports a deleted row', () => {
    expect(historyFromRow('s1:r1', { deleted_at: '2026-12-07T19:00:00Z' })).toEqual({
      kind: 'deleted',
    });
  });

  it('drops a row it cannot read and an out-of-range rating', () => {
    const values = historyRowValues(ENTRY);

    expect(historyFromRow('s1:r1', { ...values, cooked_at: 'soon' })).toBeNull();
    expect(historyFromRow('s1:r1', { ...values, servings: 0 })).toBeNull();
    expect(historyFromRow('s1:r1', { ...values, title: undefined })).toBeNull();
    const outcome = historyFromRow('s1:r1', { ...values, rating: 9 });
    expect(outcome?.kind === 'entry' && outcome.entry.rating).toBeUndefined();
  });
});
