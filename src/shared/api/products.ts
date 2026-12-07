import {
  catalogVersion,
  parseProduct,
  type Product,
  productFromRow,
} from '~/domain/products/catalog';
import catalog from '~/shared/data/products/catalog.json';
import { reportError } from '~/shared/services/crashReporting';
import { useProductsStore } from '~/shared/store/products';

import { getSupabase } from './client';

// The products catalogue on the device (docs/02-architecture.md, «Довідник продуктів на
// пристрої»). With a Supabase project it is the server's `products` and `product_names`, kept in
// the `products` store and refetched only when the server's version changes, so it works
// offline. A build without a project uses the stand-in bundled with the app
// (`shared/data/products/catalog.json`, docs/owner-questions.md, Т56).

// PostgREST returns at most 1000 rows per request.
const PAGE_SIZE = 1000;

let standIn: Product[] | null = null;

const standInProducts = (): Product[] => {
  if (standIn) return standIn;
  standIn = (catalog as unknown[]).flatMap(input => {
    const product = parseProduct(input);
    if (!product) {
      reportError(new Error('Malformed catalogue product'), 'products.parse');
      return [];
    }
    return [product];
  });
  return standIn;
};

export const usesServerCatalogue = (): boolean => getSupabase() !== null;

// The catalogue to use, given the stored copy of the server's.
export const catalogueProducts = (stored: Product[]): Product[] =>
  usesServerCatalogue() ? stored : standInProducts();

const indexes = new WeakMap<Product[], Map<string, Product>>();

export const indexProducts = (products: Product[]): Map<string, Product> => {
  const known = indexes.get(products);
  if (known) return known;
  const index = new Map(products.map(product => [product.id, product]));
  indexes.set(products, index);
  return index;
};

// For code outside React (the search api, the shopping service). Screens use
// `useProductCatalogue`, which also re-renders when a fresh copy arrives.
export const listProducts = (): Product[] =>
  catalogueProducts(useProductsStore.getState().products);

export const findProduct = (id: string): Product | undefined =>
  indexProducts(listProducts()).get(id);

interface ServerProductRow {
  id: string;
  department: string;
  tags: string[];
  default_unit: string | null;
  product_names: { locale: string; name: string; aliases: string[] }[];
}

const fetchAllProducts = async (
  supabase: NonNullable<ReturnType<typeof getSupabase>>,
): Promise<ServerProductRow[]> => {
  const rows: ServerProductRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('products')
      .select('id, department, tags, default_unit, product_names (locale, name, aliases)')
      .order('id')
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE_SIZE) return rows;
  }
};

// Checks the server's version (one small request) and refetches the whole catalogue only when it
// differs from the copy on the device. Throws on a failed request; the copy stays as it was.
// Returns the version now on the device, null in a build without a project.
export const refreshProducts = async (): Promise<string | null> => {
  const supabase = getSupabase();
  if (!supabase) return null;
  const latest = await supabase
    .from('products')
    .select('updated_at', { count: 'exact' })
    .order('updated_at', { ascending: false })
    .limit(1);
  if (latest.error) throw latest.error;
  const version = catalogVersion(latest.count ?? 0, latest.data[0]?.updated_at ?? null);
  if (useProductsStore.getState().version === version) return version;

  const rows = await fetchAllProducts(supabase);
  const products = rows.flatMap(row => {
    const product = productFromRow({
      id: row.id,
      department: row.department,
      tags: row.tags,
      defaultUnit: row.default_unit,
      names: row.product_names,
    });
    if (!product) {
      reportError(new Error(`Unreadable catalogue product ${row.id}`), 'products.refresh');
      return [];
    }
    return [product];
  });
  useProductsStore.getState().replace(version, products);
  return version;
};

// The version is checked at most this often while the app runs; a failed check (offline) is
// retried the next time a screen asks.
export const CHECK_INTERVAL_MS = 60 * 60 * 1000;

let checkedAt: number | null = null;
let inFlight: Promise<void> | null = null;

// What screens call (through `useProductCatalogue`): one check at a time, none within an hour of
// the last good one. Never throws; a failure other than the network is reported.
export const refreshProductsIfStale = (now: number): Promise<void> => {
  if (!usesServerCatalogue()) return Promise.resolve();
  if (inFlight) return inFlight;
  if (checkedAt !== null && now - checkedAt < CHECK_INTERVAL_MS) return Promise.resolve();
  inFlight = refreshProducts()
    .then(() => {
      checkedAt = now;
    })
    .catch((error: unknown) => {
      // A Supabase error is a plain object with a `message`, not an `Error`.
      const message =
        typeof error === 'object' && error !== null && 'message' in error
          ? String(error.message)
          : String(error);
      if (!/fetch|network/i.test(message)) reportError(error, 'products.refresh');
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
};

// Tests start from a catalogue that was never checked.
export const resetProductChecks = (): void => {
  checkedAt = null;
  inFlight = null;
};
