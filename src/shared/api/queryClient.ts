import { QueryClient } from '@tanstack/react-query';

// One cache for the app. Screens never call useQuery themselves: they use the domain hooks in
// src/shared/api/queries and src/shared/api/mutations.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 2,
    },
  },
});
