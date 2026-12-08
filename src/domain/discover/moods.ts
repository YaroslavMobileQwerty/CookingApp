import type { ProductTag } from '~/domain/products/catalog';
import type { Recipe } from '~/domain/recipe/types';
import { normalizeName } from '~/domain/shopping/merge';
import type { AllergenOption, AvoidedOption } from '~/domain/tastes/options';
import type { Tastes } from '~/domain/tastes/tastes';

// C3 · крок 2 «Чого хочеться»: the chips and what each one asks of a recipe. The words live in
// i18n (`discover.mood.*`). The lists are the ones docs/03-screens.md names; how a chip reads a
// recipe is provisional (docs/owner-questions.md, Т57).

export const POSITIVE_MOODS = ['quick', 'hearty', 'light', 'asian', 'baked'] as const;
export type PositiveMood = (typeof POSITIVE_MOODS)[number];

// «Свій варіант»: the recipe tags a person can ask for by name. Only the ones that have words in
// i18n (`discover.mood.tags.*`); «quick», «hearty» and «light» are chips already.
export const WISH_TAGS = [
  'breakfast',
  'lunch',
  'dinner',
  'main',
  'soup',
  'salad',
  'side',
  'snack',
  'dessert',
  'baking',
  'bread',
  'sauce',
  'festive',
  'kids',
  'vegetarian',
  'vegan',
] as const;
export type WishTag = (typeof WISH_TAGS)[number];

const WISH_PREFIX = 'tag:';
export type WishChip = `tag:${WishTag}`;
export type PositiveChip = PositiveMood | WishChip;

export const wishChip = (tag: WishTag): WishChip => `${WISH_PREFIX}${tag}`;

// The tag behind a «свій варіант» chip; null for a mood.
export const wishTagOf = (chip: PositiveChip): WishTag | null => {
  if (!chip.startsWith(WISH_PREFIX)) return null;
  const tag = chip.slice(WISH_PREFIX.length);
  return WISH_TAGS.find(item => item === tag) ?? null;
};

// «Наявні теги»: the ones at least one of these recipes has, in the order of `WISH_TAGS`.
export const wishTagsIn = (recipes: readonly Recipe[]): WishTag[] =>
  WISH_TAGS.filter(tag => recipes.some(recipe => recipe.tags.includes(tag)));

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

export const fitsPositive = (chip: PositiveChip, facts: RecipeFacts): boolean => {
  const { recipe } = facts;
  const tag = wishTagOf(chip);
  if (tag) return recipe.tags.includes(tag);
  switch (chip) {
    case 'quick':
      return recipe.tags.includes('quick') || facts.totalSec <= QUICK_MAX_SEC;
    case 'hearty':
      return recipe.tags.includes('hearty');
    case 'light':
      return recipe.tags.includes('light');
    case 'asian':
      return recipe.cuisine === 'asian';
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
export const chipCode = (chip: PositiveChip | NegativeChip): string =>
  chip.startsWith('custom:') ? 'custom' : chip.replace(':', '_');
