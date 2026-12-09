// The questions and options of A3 · Смаки та кухня (docs/06-interactions/A-entry.md, A3).
// Ids are stored, synced and sent in `tastes_option_toggled`; the labels live in i18n under
// `entry.tastes.options.<id>`. The lists follow the A3 mockups.

export const TASTE_QUESTIONS = ['diet', 'cuisines', 'equipment', 'units'] as const;
export type TasteQuestion = (typeof TASTE_QUESTIONS)[number];
// «Смаки та обладнання» from I1: the units are edited in I5 «Одиниці та мова», so they are not
// asked again (decision of 08.12.2026).
export const EDIT_TASTE_QUESTIONS = TASTE_QUESTIONS.filter(question => question !== 'units');

export const DIET_OPTIONS = ['vegetarian', 'vegan', 'pescatarian', 'halal', 'kosher'] as const;
export type DietOption = (typeof DIET_OPTIONS)[number];

export const CUISINE_OPTIONS = [
  'ukrainian',
  'italian',
  'asian',
  'georgian',
  'mexican',
  'french',
  'mediterranean',
] as const;
export type CuisineOption = (typeof CUISINE_OPTIONS)[number];

// «Не їм». Products the user types in are kept as text until the product dictionary exists.
export const AVOIDED_OPTIONS = ['mushrooms', 'liver', 'cilantro', 'olives'] as const;
export type AvoidedOption = (typeof AVOIDED_OPTIONS)[number];

export const ALLERGEN_OPTIONS = [
  'gluten',
  'lactose',
  'nuts',
  'peanuts',
  'eggs',
  'seafood',
] as const;
export type AllergenOption = (typeof ALLERGEN_OPTIONS)[number];

export const EQUIPMENT_OPTIONS = ['oven', 'multicooker', 'blender', 'microwave', 'grill'] as const;
export type EquipmentOption = (typeof EQUIPMENT_OPTIONS)[number];

export const UNIT_SYSTEMS = ['metric', 'imperial'] as const;
export type UnitSystem = (typeof UNIT_SYSTEMS)[number];

// Конфорки «−» / «+»: from 1 to 6, 4 by default.
export const MIN_BURNERS = 1;
export const MAX_BURNERS = 6;
export const DEFAULT_BURNERS = 4;

// The longest product name a user may type into «Додати своє».
export const MAX_CUSTOM_AVOIDED_LENGTH = 40;
