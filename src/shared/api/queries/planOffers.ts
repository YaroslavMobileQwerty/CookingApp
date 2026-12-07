import { useQuery } from '@tanstack/react-query';

import { loadPlanOffers } from '~/shared/services/purchases';

import { keys } from '~/shared/api/keys';

// J1: the two plans with the store's prices for this account. Not cached across opens: the
// introductory offer depends on what the account already bought.
export const usePlanOffers = () =>
  useQuery({
    queryKey: keys.planOffers.all,
    queryFn: loadPlanOffers,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
