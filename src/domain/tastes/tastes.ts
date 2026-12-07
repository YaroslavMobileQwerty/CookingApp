import {
  type AllergenOption,
  type AvoidedOption,
  type CuisineOption,
  DEFAULT_BURNERS,
  type DietOption,
  type EquipmentOption,
  MAX_BURNERS,
  MIN_BURNERS,
  TASTE_QUESTIONS,
  type TasteQuestion,
  type UnitSystem,
} from './options';

export interface Tastes {
  diet: DietOption[];
  cuisines: CuisineOption[];
  avoided: AvoidedOption[];
  // «Додати своє»: typed by the user, not yet linked to the product dictionary.
  avoidedCustom: string[];
  allergens: AllergenOption[];
  burners: number;
  equipment: EquipmentOption[];
  // `null` until the user picks one; the app then follows the device region.
  units: UnitSystem | null;
}

export const EMPTY_TASTES: Tastes = {
  diet: [],
  cuisines: [],
  avoided: [],
  avoidedCustom: [],
  allergens: [],
  burners: DEFAULT_BURNERS,
  equipment: [],
  units: null,
};

export const toggleOption = <Option>(selected: readonly Option[], option: Option): Option[] =>
  selected.includes(option) ? selected.filter(item => item !== option) : [...selected, option];

export const clampBurners = (burners: number): number =>
  Math.min(MAX_BURNERS, Math.max(MIN_BURNERS, Math.round(burners)));

// Default unit system for the device region: only the US measures recipes in imperial units.
export const unitsForRegion = (measurementSystem: string | null | undefined): UnitSystem =>
  measurementSystem === 'us' ? 'imperial' : 'metric';

// `selected_count` of `tastes_question_answered`: how many choices the page holds. Equipment
// counts its appliances; burners always have a value and are not a choice. Units count one.
export const selectedCount = (tastes: Tastes, question: TasteQuestion): number => {
  switch (question) {
    case 'diet':
      return tastes.diet.length;
    case 'cuisines':
      return (
        tastes.cuisines.length +
        tastes.avoided.length +
        tastes.avoidedCustom.length +
        tastes.allergens.length
      );
    case 'equipment':
      return tastes.equipment.length;
    case 'units':
      return 1;
  }
};

// Adds a product typed into «Додати своє». Returns the list unchanged for an empty name or a
// name already there, compared without case and surrounding spaces.
export const addCustomAvoided = (custom: readonly string[], text: string): string[] => {
  const name = text.trim().replace(/\s+/g, ' ');
  if (!name) return [...custom];
  const key = name.toLocaleLowerCase();
  if (custom.some(item => item.toLocaleLowerCase() === key)) return [...custom];
  return [...custom, name];
};

// The answers each question holds, for `changed_questions` of `tastes_updated`.
const QUESTION_FIELDS: Record<TasteQuestion, readonly (keyof Tastes)[]> = {
  diet: ['diet'],
  cuisines: ['cuisines', 'avoided', 'avoidedCustom', 'allergens'],
  equipment: ['burners', 'equipment'],
  units: ['units'],
};

const sameAnswer = (a: Tastes[keyof Tastes], b: Tastes[keyof Tastes]): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every(item => (b as readonly unknown[]).includes(item));
  }
  return a === b;
};

// Questions whose answers differ, in page order. Order of choices inside a question is ignored.
export const changedQuestions = (before: Tastes, after: Tastes): TasteQuestion[] =>
  TASTE_QUESTIONS.filter(question =>
    QUESTION_FIELDS[question].some(field => !sameAnswer(before[field], after[field])),
  );
