import { z } from 'zod';

import type { RecipeLocale } from '~/domain/recipe/types';
import {
  ALLERGEN_OPTIONS,
  type AllergenOption,
  DIET_OPTIONS,
  type DietOption,
  EQUIPMENT_OPTIONS,
  type EquipmentOption,
  MAX_BURNERS,
  MIN_BURNERS,
} from '~/domain/tastes/options';
import type { Tastes } from '~/domain/tastes/tastes';

// E6 · AI-генерація (docs/06-interactions/E-create.md): what the app asks the `ai` function for.
// The answer is a recipe on tracks with the places the model is unsure about, the same shape the
// parallelizer returns (`ParallelizeResult`), so E7 checks both the same way.

const LOCALES = ['uk', 'en', 'de', 'pt'] as const satisfies readonly RecipeLocale[];

// E6 «Поле запиту · до 300 символів».
export const MAX_GENERATE_PROMPT = 300;
// Products from C5; more than this is not a request for one dish.
export const MAX_GENERATE_PRODUCTS = 30;
const MAX_AVOID = 30;
const MAX_AVOID_LENGTH = 40;

// E6 «Чипи-уточнення (час, порції, кухня)». The values are an assumption (docs/owner-questions.md).
export const GENERATE_CHIPS = [
  'quick',
  'forOne',
  'forFour',
  'ukrainian',
  'italian',
  'asian',
] as const;
export type GenerateChip = (typeof GENERATE_CHIPS)[number];

// Chips of one kind exclude each other: a dish is not for one and for four at once.
const CHIP_GROUPS: readonly (readonly GenerateChip[])[] = [
  ['quick'],
  ['forOne', 'forFour'],
  ['ukrainian', 'italian', 'asian'],
];

export const QUICK_MINUTES = 30;
export const DEFAULT_GENERATE_SERVINGS = 2;

export const toggleGenerateChip = (
  selected: readonly GenerateChip[],
  chip: GenerateChip,
): GenerateChip[] => {
  if (selected.includes(chip)) return selected.filter(item => item !== chip);
  const group = CHIP_GROUPS.find(items => items.includes(chip)) ?? [chip];
  return [...selected.filter(item => !group.includes(item)), chip];
};

// The servings the chips ask for.
export const chipServings = (chips: readonly GenerateChip[]): number =>
  chips.includes('forOne') ? 1 : chips.includes('forFour') ? 4 : DEFAULT_GENERATE_SERVINGS;

// «Врахувати мої смаки»: what the dish must respect, from A3. Cuisines and units are not limits.
export interface GenerateTastes {
  diet: DietOption[];
  // Products not to use: the A3 options and the user's own words.
  avoid: string[];
  allergens: AllergenOption[];
  // Empty means the user has not said; the model then assumes an ordinary kitchen.
  equipment: EquipmentOption[];
  burners: number;
}

export const generateTastes = (tastes: Tastes): GenerateTastes => ({
  diet: tastes.diet,
  avoid: [...tastes.avoided, ...tastes.avoidedCustom],
  allergens: tastes.allergens,
  equipment: tastes.equipment,
  burners: tastes.burners,
});

export interface GenerateRequest {
  locale: RecipeLocale;
  prompt: string;
  chips: GenerateChip[];
  // Product names in the request language, from C5 or typed.
  products: string[];
  tastes?: GenerateTastes;
}

// E6 «Згенерувати · неактивна, якщо поле порожнє й немає продуктів».
export const canGenerate = (prompt: string, products: readonly string[]): boolean =>
  prompt.trim().length > 0 || products.length > 0;

const tastesSchema = z.object({
  diet: z.array(z.enum(DIET_OPTIONS)),
  avoid: z.array(z.string().trim().min(1).max(MAX_AVOID_LENGTH)).max(MAX_AVOID),
  allergens: z.array(z.enum(ALLERGEN_OPTIONS)),
  equipment: z.array(z.enum(EQUIPMENT_OPTIONS)),
  burners: z.number().int().min(MIN_BURNERS).max(MAX_BURNERS),
}) satisfies z.ZodType<GenerateTastes>;

export const generateRequestSchema = z
  .object({
    locale: z.enum(LOCALES),
    prompt: z.string().max(MAX_GENERATE_PROMPT),
    chips: z.array(z.enum(GENERATE_CHIPS)),
    products: z.array(z.string().trim().min(1).max(MAX_AVOID_LENGTH)).max(MAX_GENERATE_PRODUCTS),
    tastes: tastesSchema.optional(),
  })
  .refine(request => canGenerate(request.prompt, request.products), {
    message: 'a prompt or products',
  }) satisfies z.ZodType<GenerateRequest>;
