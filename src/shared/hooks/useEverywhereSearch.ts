import { useMemo } from 'react';

import { emptyFilters, type SearchFilters } from '~/domain/search/filters';
import { SUGGEST_MIN_LENGTH } from '~/domain/search/match';
import { useSearchResults } from '~/shared/api/queries/search';
import { SearchError, type SearchHit } from '~/shared/api/search';
import { useDebounced } from '~/shared/hooks/useDebounced';
import { useNetworkStore } from '~/shared/store/network';

const SEARCH_DELAY_MS = 300;
const NO_FILTERS = emptyFilters();

// `idle`: nothing to look for yet — too few letters and no filter.
export type EverywhereState = 'idle' | 'loading' | 'offline' | 'failed' | 'ready';

export interface EverywhereSearch {
  hits: SearchHit[];
  state: EverywhereState;
}

// A search among all recipes (C1 «Усі») from a recipe picker: F1 «Додати страву» and B1 «Обрати
// рецепт». The words wait 300 ms; filters alone are a search too. Offline it says so and never
// waits for the network.
export const useEverywhereSearch = (
  query: string,
  isEnabled: boolean,
  filters: SearchFilters = NO_FILTERS,
  hasFilters = false,
): EverywhereSearch => {
  const isOnline = useNetworkStore(state => state.isOnline);
  const settled = useDebounced(query.trim(), SEARCH_DELAY_MS);
  const isAsked = settled.length >= SUGGEST_MIN_LENGTH || hasFilters;
  const results = useSearchResults(
    'all',
    settled.length >= SUGGEST_MIN_LENGTH ? settled : '',
    filters,
    isEnabled && isAsked && isOnline,
  );
  const hits = useMemo(
    () => (results.data?.pages ?? []).flatMap(page => page.hits),
    [results.data],
  );
  const state: EverywhereState = !isAsked
    ? 'idle'
    : !isOnline
      ? 'offline'
      : results.isError
        ? results.error instanceof SearchError && results.error.code === 'offline'
          ? 'offline'
          : 'failed'
        : results.isSuccess
          ? 'ready'
          : 'loading';
  return { hits, state };
};
