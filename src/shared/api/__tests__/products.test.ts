import {
  CHECK_INTERVAL_MS,
  findProduct,
  listProducts,
  refreshProducts,
  refreshProductsIfStale,
  resetProductChecks,
} from '~/shared/api/products';
import { reportError } from '~/shared/services/crashReporting';
import { useProductsStore } from '~/shared/store/products';

// A stand-in for the few PostgREST calls the catalogue makes: the version check
// (`select … count … order … limit`) and the paged fetch (`select … order … range`).
type Row = {
  id: string;
  department: string;
  tags: string[];
  default_unit: string | null;
  updated_at: string;
  product_names: { locale: string; name: string; aliases: string[] }[];
};

let rows: Row[] = [];
let failWith: { message: string } | null = null;
const ranges: [number, number][] = [];

const mockClient = {
  from: () => ({
    select: () => ({
      order: (column: string) => ({
        limit: () => {
          if (failWith) return Promise.resolve({ data: null, count: null, error: failWith });
          const latest = [...rows].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
          return Promise.resolve({
            data: latest.slice(0, 1).map(row => ({ updated_at: row.updated_at })),
            count: rows.length,
            error: null,
          });
        },
        range: (from: number, to: number) => {
          ranges.push([from, to]);
          const sorted = [...rows].sort((a, b) =>
            a[column as 'id'].localeCompare(b[column as 'id']),
          );
          return Promise.resolve({ data: sorted.slice(from, to + 1), error: null });
        },
      }),
    }),
  }),
};

let mockHasProject = true;
jest.mock('~/shared/api/client', () => ({
  getSupabase: () => (mockHasProject ? mockClient : null),
}));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const row = (id: string, updatedAt: string, uk = id): Row => ({
  id,
  department: 'produce',
  tags: [],
  default_unit: null,
  updated_at: updatedAt,
  product_names: [
    { locale: 'uk', name: uk, aliases: [] },
    { locale: 'en', name: id, aliases: [] },
  ],
});

beforeEach(() => {
  jest.clearAllMocks();
  mockHasProject = true;
  rows = [];
  failWith = null;
  ranges.length = 0;
  useProductsStore.getState().reset();
  resetProductChecks();
});

describe('products catalogue on the device', () => {
  it('fetches the catalogue when the server version differs and keeps it in the store', async () => {
    rows = [
      { ...row('onion', '2026-12-13T10:00:00Z', 'Цибуля'), default_unit: 'pcs' },
      row('beet', '2026-12-13T11:00:00Z'),
    ];

    const version = await refreshProducts();

    expect(version).toBe('2:2026-12-13T11:00:00Z');
    expect(useProductsStore.getState().version).toBe(version);
    expect(listProducts().map(product => product.id)).toEqual(['beet', 'onion']);
    expect(findProduct('onion')?.names.uk).toBe('Цибуля');
    // Т80: the default unit comes with the product; a product without one has none.
    expect(findProduct('onion')?.defaultUnit).toBe('pcs');
    expect(findProduct('beet')?.defaultUnit).toBeUndefined();
  });

  it('does not refetch while the version is the same', async () => {
    rows = [row('onion', '2026-12-13T10:00:00Z')];
    await refreshProducts();
    ranges.length = 0;

    await refreshProducts();

    expect(ranges).toEqual([]);
  });

  it('reads past the first thousand rows', async () => {
    rows = Array.from({ length: 1001 }, (_, index) =>
      row(`p${String(index).padStart(4, '0')}`, '2026-12-13T10:00:00Z'),
    );

    await refreshProducts();

    expect(ranges).toEqual([
      [0, 999],
      [1000, 1999],
    ]);
    expect(listProducts()).toHaveLength(1001);
  });

  it('leaves out and reports a product it cannot read', async () => {
    rows = [
      row('onion', '2026-12-13T10:00:00Z'),
      { ...row('nameless', '2026-12-13T10:00:00Z'), product_names: [] },
    ];

    await refreshProducts();

    expect(listProducts().map(product => product.id)).toEqual(['onion']);
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it('keeps the copy when the check fails, quietly when offline', async () => {
    rows = [row('onion', '2026-12-13T10:00:00Z')];
    await refreshProducts();
    resetProductChecks();
    failWith = { message: 'TypeError: Network request failed' };

    await refreshProductsIfStale(0);

    expect(listProducts().map(product => product.id)).toEqual(['onion']);
    expect(reportError).not.toHaveBeenCalled();
  });

  it('checks at most once an hour after a good check', async () => {
    rows = [row('onion', '2026-12-13T10:00:00Z')];
    await refreshProductsIfStale(0);
    rows = [row('onion', '2026-12-13T10:00:00Z'), row('beet', '2026-12-13T12:00:00Z')];

    await refreshProductsIfStale(CHECK_INTERVAL_MS - 1);
    expect(listProducts()).toHaveLength(1);

    await refreshProductsIfStale(CHECK_INTERVAL_MS);
    expect(listProducts()).toHaveLength(2);
  });

  it('uses the stand-in bundled with the app in a build without a project', async () => {
    mockHasProject = false;

    expect(await refreshProducts()).toBeNull();
    expect(findProduct('salt')?.names.uk).toBe('Сіль');
  });
});
