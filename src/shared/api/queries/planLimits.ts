import { useQuery } from '@tanstack/react-query';

import { DEFAULT_PLAN_LIMITS, type PlanLimits } from '~/domain/subscription/limits';
import { useAuthStore } from '~/shared/store/auth';

import { getSupabase } from '~/shared/api/client';
import { keys } from '~/shared/api/keys';

const HOUR_MS = 60 * 60 * 1000;

// J1: «числа лімітів приходять із сервера» (`plan_limits`). Without a project or a session the
// decided numbers apply.
export const fetchPlanLimits = async (): Promise<PlanLimits> => {
  const supabase = getSupabase();
  if (!supabase) return DEFAULT_PLAN_LIMITS;
  const { data, error } = await supabase
    .from('plan_limits')
    .select('free_cookings, book_recipes, shopping_recipes')
    .maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_PLAN_LIMITS;
  return {
    freeCookings: data.free_cookings,
    bookRecipes: data.book_recipes,
    shoppingRecipes: data.shopping_recipes,
  };
};

// The free plan's numbers; the decided ones until the server answers, and offline.
export const usePlanLimits = (): PlanLimits => {
  const userId = useAuthStore(state => state.user?.id);
  const query = useQuery({
    queryKey: keys.planLimits.detail(userId ?? ''),
    queryFn: fetchPlanLimits,
    enabled: userId !== undefined,
    staleTime: HOUR_MS,
  });
  return query.data ?? DEFAULT_PLAN_LIMITS;
};
