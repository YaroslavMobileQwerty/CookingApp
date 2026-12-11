import type { ProductTag } from '~/domain/products/catalog';
import type { Recipe } from '~/domain/recipe/types';
import { normalizeName } from '~/domain/shopping/merge';
import type { AllergenOption, AvoidedOption } from '~/domain/tastes/options';
import type { Tastes } from '~/domain/tastes/tastes';

// C3 · «Чого хочеться»: the tiles and chips and what each one asks of a recipe. The words live in
// i18n (`discover.mood.*`). How a chip reads a recipe is provisional (docs/owner-questions.md, Т57).

// «Тип страви»: twelve recipe tags, each a tile with a drawing (decision 11.12.2026).
export const DISCOVER_DISH_TYPES = [
  'breakfast',
  'lunch',
  'dinner',
  'soup',
  'main',
  'salad',
  'side',
  'snack',
  'baking',
  'dessert',
  'bread',
  'sauce',
] as const;
export type DiscoverDishType = (typeof DISCOVER_DISH_TYPES)[number];

// «Яке»: «азійське» moved to the cuisines under «Кухня й інше».
export const MOODS = ['quick', 'hearty', 'light', 'baked'] as const;
export type Mood = (typeof MOODS)[number];

export const BASE_NEGATIVE = ['noMeat', 'notSpicy', 'noOven'] as const;
type BaseNegative = (typeof BASE_NEGATIVE)[number];

// Restrictions that come from A3 «Смаки» and are on from the start.
export type NegativeChip =
  | BaseNegative
  | 'vegan'
  | 'noPork'
  | `avoid:${AvoidedOption}`
  | `allergen:${AllergenOption}`
  | `custom:${string}`;

// «Швидке» without a «quick» tag: a recipe done in this time or less.
export const QUICK_MAX_SEC = 30 * 60;

export interface RecipeFacts {
  recipe: Recipe;
  totalSec: number;
  // Tags of the catalogue products the recipe uses.
  productTags: ReadonlySet<ProductTag>;
}

const hasOven = (recipe: Recipe) =>
  recipe.tracks.some(track => track.kind === 'oven') ||
  recipe.steps.some(step => step.process === 'bake');

export const fitsDishType = (dishType: DiscoverDishType, facts: RecipeFacts): boolean =>
  facts.recipe.tags.includes(dishType);

export const fitsMood = (mood: Mood, facts: RecipeFacts): boolean => {
  const { recipe } = facts;
  switch (mood) {
    case 'quick':
      return recipe.tags.includes('quick') || facts.totalSec <= QUICK_MAX_SEC;
    case 'hearty':
      return recipe.tags.includes('hearty');
    case 'light':
      return recipe.tags.includes('light');
    case 'baked':
      return hasOven(recipe);
    default:
      return false;
  }
};

const AVOIDED_TAG: Record<AvoidedOption, ProductTag> = {
  mushrooms: 'mushroom',
  liver: 'liver',
  cilantro: 'cilantro',
  olives: 'olive',
};

const ALLERGEN_TAG: Record<AllergenOption, ProductTag> = {
  gluten: 'gluten',
  lactose: 'dairy',
  nuts: 'nuts',
  peanuts: 'peanuts',
  eggs: 'egg',
  seafood: 'seafood',
};

const VEGAN_EXCLUDES: readonly ProductTag[] = ['meat', 'fish', 'seafood', 'dairy', 'egg', 'honey'];

// The catalogue product tags a restriction keeps out; none for the chips that read the recipe
// itself (spicy, oven, a typed word). C1 search sends the products behind these tags.
export const productTagsOf = (chip: NegativeChip): readonly ProductTag[] => {
  if (chip.startsWith('avoid:')) {
    const tag = AVOIDED_TAG[chip.slice('avoid:'.length) as AvoidedOption];
    return tag ? [tag] : [];
  }
  if (chip.startsWith('allergen:')) {
    const tag = ALLERGEN_TAG[chip.slice('allergen:'.length) as AllergenOption];
    return tag ? [tag] : [];
  }
  if (chip === 'noMeat') return ['meat'];
  if (chip === 'noPork') return ['pork'];
  if (chip === 'vegan') return VEGAN_EXCLUDES;
  return [];
};

// True when the recipe passes this restriction.
export const fitsNegative = (chip: NegativeChip, facts: RecipeFacts): boolean => {
  const { recipe, productTags } = facts;
  if (productTagsOf(chip).some(tag => productTags.has(tag))) return false;
  if (chip.startsWith('custom:')) {
    const word = normalizeName(chip.slice('custom:'.length));
    return !word || !recipe.ingredients.some(item => normalizeName(item.name).includes(word));
  }
  if (chip === 'notSpicy') return !recipe.tags.includes('spicy');
  if (chip === 'noOven') return !hasOven(recipe);
  return true;
};

// The restrictions A3 already holds, switched on when the wizard opens. A diet without meat is
// «без м'яса»; halal and kosher keep pork out (the catalogue knows no more yet). «Без духовки»
// only when the person listed their appliances and the oven is not among them.
export const negativeFromTastes = (tastes: Tastes): NegativeChip[] => {
  const chips: NegativeChip[] = [];
  const add = (chip: NegativeChip) => {
    if (!chips.includes(chip)) chips.push(chip);
  };
  if (tastes.diet.includes('vegan')) add('vegan');
  if (tastes.diet.includes('vegetarian') || tastes.diet.includes('pescatarian')) add('noMeat');
  if (tastes.diet.includes('halal') || tastes.diet.includes('kosher')) add('noPork');
  if (tastes.equipment.length > 0 && !tastes.equipment.includes('oven')) add('noOven');
  tastes.avoided.forEach(option => add(`avoid:${option}`));
  tastes.allergens.forEach(option => add(`allergen:${option}`));
  tastes.avoidedCustom.forEach(name => add(`custom:${name}`));
  return chips;
};

// Step 2 shows the three base chips, then the ones from A3.
export const negativeChipsFor = (fromTastes: readonly NegativeChip[]): NegativeChip[] => [
  ...BASE_NEGATIVE,
  ...fromTastes.filter(chip => !(BASE_NEGATIVE as readonly string[]).includes(chip)),
];

// `chip` of `discover_mood_toggled`: the code, never the words a person typed.
export const chipCode = (chip: NegativeChip): string =>
  chip.startsWith('custom:') ? 'custom' : chip.replace(':', '_');

// The same codes for the positive groups of «Чого хочеться».
export const dishTypeCode = (dishType: DiscoverDishType): string => `tag_${dishType}`;
export const cuisineCode = (cuisine: string): string => `cuisine_${cuisine}`;
export const difficultyCode = (difficulty: string): string => `difficulty_${difficulty}`;
