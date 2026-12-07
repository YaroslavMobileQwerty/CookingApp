import { getSupabase } from './client';

// Covers and step photos live in the private `recipe-media` bucket (`base/<recipeId>/…` for the
// base, `<authorId>/<recipeId>/…` for people's recipes) and are read through signed links.
const BUCKET = 'recipe-media';

// The device keeps a photo in its image cache under the link it was loaded by, and offline it is
// found only by that same link. A long life lets that link keep working online too, after the
// cache drops the copy.
const URL_TTL_SEC = 365 * 24 * 60 * 60;

// Storage path → signed link, for the paths the server signed. Without a project (the development
// build with mocks) nothing is signed, and the photo falls back like a missing one.
export const signRecipeMedia = async (
  paths: readonly string[],
): Promise<Record<string, string>> => {
  const supabase = getSupabase();
  if (!supabase || paths.length === 0) return {};
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls([...paths], URL_TTL_SEC);
  if (error) throw error;
  return Object.fromEntries(
    data.flatMap(item => (item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [])),
  );
};
