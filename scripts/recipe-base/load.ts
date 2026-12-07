import { parseRecipe } from '~/domain/recipe/schema';
import type { RecipeTranslation } from '~/domain/recipe/translation';
import type { Recipe } from '~/domain/recipe/types';
import { validateRecipe } from '~/domain/recipe/validate';
import { type RecipeInsertRows, recipeToRows } from '~/shared/api/recipeRows';
import type { Json } from '~/shared/api/types.gen';

import type { CatalogProduct } from './products';
import type { StoredFile } from './record';

// Stage 7: the finished recipe into the live base. Only the pipeline writes base recipes, with
// the service role (docs/02-architecture.md, «Зберігання в Supabase»). Every recipe is checked
// against the schema and the graph rules once more right before it is written.

export interface BaseStore {
  saveProducts: (catalog: CatalogProduct[]) => Promise<void>;
  saveRecipe: (rows: RecipeInsertRows, translations: RecipeTranslation[]) => Promise<void>;
}

export type LoadCheck = { ok: true; rows: RecipeInsertRows } | { ok: false; problems: string[] };

export const prepareRows = (recipe: Recipe, cover: StoredFile | undefined): LoadCheck => {
  const parsed = parseRecipe(recipe);
  if (!parsed.ok) return { ok: false, problems: [parsed.error] };
  const issues = validateRecipe(parsed.recipe);
  if (issues.length > 0) return { ok: false, problems: issues.map(issue => JSON.stringify(issue)) };
  if (!recipe.coverPhoto) return { ok: false, problems: ['coverMissing'] };
  const rows = recipeToRows(parsed.recipe);
  // The cover column keeps the file's author and licence, which the domain model does not carry.
  if (cover) rows.recipe.cover_photo = JSON.parse(JSON.stringify(cover)) as Json;
  // Only reviewed recipes reach this stage, and search reads only approved ones (02-architecture,
  // «Модерація»: базові рецепти — `approved`). The column defaults to `pending`.
  rows.recipe.moderation = 'approved';
  return { ok: true, rows };
};

// Plain table writes for the service role: `replace_recipe_parts` checks the caller is the
// author, which a base recipe has none of.
export interface TableClient {
  upsert: (table: string, rows: unknown[], onConflict: string) => Promise<void>;
  deleteWhere: (table: string, column: string, value: string) => Promise<void>;
}

export const createBaseStore = (client: TableClient): BaseStore => ({
  saveProducts: async catalog => {
    await client.upsert(
      'products',
      catalog.map(product => ({
        id: product.id,
        department: product.department,
        default_unit: product.default_unit,
        tags: product.tags ?? [],
      })),
      'id',
    );
    await client.upsert(
      'product_names',
      catalog.flatMap(product =>
        Object.entries(product.names).map(([locale, names]) => ({
          product_id: product.id,
          locale,
          name: names.name,
          aliases: names.aliases,
        })),
      ),
      'product_id,locale',
    );
  },
  saveRecipe: async (rows, translations) => {
    const id = rows.recipe.id as string;
    await client.upsert('recipes', [rows.recipe], 'id');
    for (const table of ['recipe_steps', 'recipe_ingredients', 'recipe_tracks']) {
      await client.deleteWhere(table, 'recipe_id', id);
    }
    await client.upsert('recipe_tracks', rows.tracks, 'recipe_id,id');
    await client.upsert('recipe_ingredients', rows.ingredients, 'recipe_id,id');
    await client.upsert('recipe_steps', rows.steps, 'recipe_id,id');
    if (translations.length > 0) {
      await client.upsert(
        'recipe_translations',
        translations.map(translation => ({
          recipe_id: id,
          locale: translation.locale,
          content: translation,
        })),
        'recipe_id,locale',
      );
    }
  },
});
