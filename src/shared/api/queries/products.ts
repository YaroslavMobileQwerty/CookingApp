import { useEffect, useMemo } from 'react';

import type { Product } from '~/domain/products/catalog';
import { useAuthStore } from '~/shared/store/auth';
import { useProductsStore } from '~/shared/store/products';

import { catalogueProducts, indexProducts, refreshProductsIfStale } from '~/shared/api/products';

export interface ProductCatalogue {
  products: Product[];
  find: (id: string) => Product | undefined;
}

// The products catalogue for a screen (E3, G1, C1, C2, C3, C5). It answers at once from the copy
// on the device and re-renders when a fresh copy arrives. With a project and a session (reading
// `products` needs one; an anonymous one is enough) it checks the server's version at most once
// an hour. Offline the check fails quietly and the copy stays. The copy lives in a store rather
// than in the query cache because it has to survive a restart without the network.
export const useProductCatalogue = (): ProductCatalogue => {
  const userId = useAuthStore(state => state.user?.id);
  useEffect(() => {
    if (userId !== undefined) void refreshProductsIfStale(Date.now());
  }, [userId]);
  const stored = useProductsStore(state => state.products);
  return useMemo(() => {
    const products = catalogueProducts(stored);
    const index = indexProducts(products);
    return { products, find: (id: string) => index.get(id) };
  }, [stored]);
};
