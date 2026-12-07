import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Product } from '~/domain/products/catalog';

import { persistOptions } from './persist';

// The server products catalogue kept on the device (docs/02-architecture.md, «Довідник продуктів
// на пристрої»), so E3, G1, C2 and C3 have it offline. It is the offline copy of `products` and
// `product_names`, written only by `refreshProducts` in `shared/api/products.ts` when the server's
// version differs from `version`.

interface PersistedProducts {
  // `catalogVersion(count, latest updated_at)` of the copy; null before the first fetch.
  version: string | null;
  products: Product[];
}

interface ProductsState extends PersistedProducts {
  replace: (version: string, products: Product[]) => void;
  reset: () => void;
}

// 2: products carry `defaultUnit` (Т80). A copy fetched before the column existed would never
// get it, since its server version may not move again, so it is dropped and fetched anew.
const VERSION = 2;
const EMPTY: PersistedProducts = { version: null, products: [] };

// A copy of another shape is dropped: the next check sees no version and fetches the catalogue
// again, which costs one request and loses nothing.
const migrate = (): PersistedProducts => EMPTY;

export const useProductsStore = create<ProductsState>()(
  persist(
    set => ({
      ...EMPTY,
      replace: (version, products) => set({ version, products }),
      reset: () => set(EMPTY),
    }),
    persistOptions<ProductsState, PersistedProducts>({
      name: 'products',
      version: VERSION,
      migrate,
      partialize: ({ version, products }) => ({ version, products }),
    }),
  ),
);
