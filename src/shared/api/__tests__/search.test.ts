import { emptyFilters } from '~/domain/search/filters';
import { getSupabase } from '~/shared/api/client';
import { listAuthorRecipes } from '~/shared/api/people';
import { searchRecipes } from '~/shared/api/search';

jest.mock('~/shared/api/client', () => ({ getSupabase: jest.fn() }));

const row = {
  id: 'r1',
  title: 'Борщ',
  cover_photo: { file: 'base/r1/cover.jpg', author: 'A. Cook', license: 'CC BY-SA 4.0' },
  total_sec: 3600,
  parallel_timers: 2,
  main_process: 'pot',
  author_id: null,
  author_name: null,
  locale: 'uk',
  is_translated: false,
  total_count: 1,
};

describe('covers on the cards (C1, I2)', () => {
  it('C1 · a search hit carries the cover path, a recipe without a photo none', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [row, { ...row, id: 'r2', cover_photo: null }],
      error: null,
    });
    jest.mocked(getSupabase).mockReturnValue({ rpc } as unknown as ReturnType<typeof getSupabase>);

    const page = await searchRecipes({
      scope: 'all',
      query: 'борщ',
      locale: 'uk',
      filters: emptyFilters(),
      page: 0,
    });

    expect(page.hits[0]).toMatchObject({ id: 'r1', coverPhoto: 'base/r1/cover.jpg' });
    expect(page.hits[1]).not.toHaveProperty('coverPhoto');
  });

  it('I2 · the author list reads the cover column', async () => {
    const query = {
      select: jest.fn(),
      eq: jest.fn(),
      is: jest.fn(),
      order: jest.fn(),
      limit: jest.fn().mockResolvedValue({ data: [row], error: null }),
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.is.mockReturnValue(query);
    query.order.mockReturnValue(query);
    jest
      .mocked(getSupabase)
      .mockReturnValue({ from: () => query } as unknown as ReturnType<typeof getSupabase>);

    const hits = await listAuthorRecipes('u1');

    expect(query.select).toHaveBeenCalledWith(expect.stringContaining('cover_photo'));
    expect(hits[0]).toMatchObject({ coverPhoto: 'base/r1/cover.jpg', authorId: 'u1' });
  });
});
