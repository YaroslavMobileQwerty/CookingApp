import type { PlanId } from '~/domain/subscription/plans';

import { getSupabase } from './client';

// J1 · the win-back discount (docs/06-interactions/J-system.md): the server counts how many an
// account has taken (`subscription_offers`). Without a project there is nothing to count against,
// so the count is read as «all used» and the discount is not offered.

export const countWinBacks = async (): Promise<number> => {
  const supabase = getSupabase();
  if (!supabase) return Number.POSITIVE_INFINITY;
  const { count, error } = await supabase
    .from('subscription_offers')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'winback');
  if (error || count === null) throw new Error(error?.message ?? 'No count');
  return count;
};

export const recordWinBack = async (plan: PlanId): Promise<void> => {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase.from('subscription_offers').insert({ kind: 'winback', plan });
  if (error) throw new Error(error.message);
};
