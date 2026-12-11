import { type DiscoverQuery, NO_LIMIT } from '~/domain/discover/match';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';

import { getSupabase } from './client';
import { getServerRecipes, rememberPreloaded } from './recipes';

// How many recipes of the base C5 looks at, and how many it asks for at once.
const MAX_CANDIDATES = 120;
const BATCH = 20;
const SEC_PER_MIN = 60;

// C5 · the recipes of the base that may fit the query, whole, with their covers. The products
// path takes those with at least one of the products; «Чого хочеться» takes those within the time.
// The match itself runs on the device, over these and the device's own (docs/06 C5).
export const listDiscoverCandidates = async (
  query: DiscoverQuery,
  locale: RecipeLocale,
): Promise<Recipe[]> => {
  const supabase = getSupabase();
  if (!supabase) return [];
  let ids: string[];
  if (query.products.length > 0) {
    const { data, error } = await supabase
      .from('recipe_ingredients')
      .select('recipe_id')
      .in('product_id', [...query.products]);
    if (error) throw new Error(error.message);
    ids = [...new Set((data ?? []).map(row => row.recipe_id))];
  } else {
    let request = supabase
      .from('recipes')
      .select('id')
      .eq('visibility', 'public')
      .is('deleted_at', null);
    if (query.timeLimitMin !== NO_LIMIT) {
      request = request.lte('total_sec', query.timeLimitMin * SEC_PER_MIN);
    }
    if (query.cuisines.length > 0) request = request.in('cuisine', [...query.cuisines]);
    if (query.difficulties.length > 0) request = request.in('difficulty', [...query.difficulties]);
    const { data, error } = await request.limit(MAX_CANDIDATES);
    if (error) throw new Error(error.message);
    ids = (data ?? []).map(row => row.id);
  }
  const wanted = ids.slice(0, MAX_CANDIDATES);
  const batches: Promise<Recipe[]>[] = [];
  for (let start = 0; start < wanted.length; start += BATCH) {
    batches.push(getServerRecipes(wanted.slice(start, start + BATCH), locale));
  }
  const recipes = (await Promise.all(batches)).flat();
  // Whole already: a recipe tapped on C5 opens on D1 without asking the server again.
  rememberPreloaded(recipes, locale);
  return recipes;
};
