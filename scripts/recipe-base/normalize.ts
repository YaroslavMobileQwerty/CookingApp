import type { Recipe, RecipeLocale, Step } from '~/domain/recipe/types';
import { BASE_AUTHOR_ID } from '~/shared/api/recipeRows';

import { parseIngredientLine } from './ingredients';
import type { ProductIndex } from './products';
import type { Doubt, PipelineRecord } from './record';
import { SOURCES } from './sources';
import { decodeEntities } from './wikitext';

// Stage 2: the raw page into our recipe model, still linear (one track, each step after the one
// before). Ingredients get amounts, units and a product from the catalogue; laying the steps out
// on tracks is the next stage's job.

// The one track a linear recipe sits on until the parallelizer lays it out.
const KITCHEN: Record<RecipeLocale, string> = {
  uk: 'Кухня',
  en: 'Kitchen',
  de: 'Küche',
  pt: 'Cozinha',
};

// Used when the page does not say how many people it serves; the reviewer is told.
export const DEFAULT_SERVINGS = 4;

const TITLE_LENGTH = 48;

// A card title from the step text: its first clause, cut at a word.
export const stepTitle = (text: string): string => {
  const clause = text.split(/[.;:!?]\s|,\s(?=\p{Ll})/u)[0] ?? text;
  if (clause.length <= TITLE_LENGTH) return clause.replace(/[.,;:]+$/, '');
  const cut = clause.slice(0, TITLE_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : TITLE_LENGTH)}…`;
};

const readServings = (text: string | undefined): number | null => {
  const match = text ? /(\d+)/.exec(text) : null;
  const value = match ? Number(match[1]) : NaN;
  return Number.isInteger(value) && value > 0 && value <= 50 ? value : null;
};

export interface NormalizeResult {
  recipe: Recipe;
  doubts: Doubt[];
  // Ingredient names the catalogue does not know.
  unmatched: { locale: RecipeLocale; name: string }[];
}

export const normalize = (record: PipelineRecord, products: ProductIndex): NormalizeResult => {
  const { raw } = record;
  const source = SOURCES[raw.sourceId];
  const doubts: Doubt[] = [];
  const unmatched: NormalizeResult['unmatched'] = [];

  const ingredients = raw.ingredients.map((line, index) => {
    const id = `i${index + 1}`;
    const parsed = parseIngredientLine(line.line, raw.locale);
    parsed.doubts.forEach(kind =>
      doubts.push({ stage: 'normalize', kind, targetId: id, detail: line.line }),
    );
    const match = products.match(parsed.name, raw.locale);
    if (!match) unmatched.push({ locale: raw.locale, name: parsed.name });
    else if (match.kind === 'partial') {
      doubts.push({
        stage: 'normalize',
        kind: 'partialProduct',
        targetId: id,
        detail: parsed.name,
      });
    }
    return {
      id,
      ...(match ? { productId: match.productId } : {}),
      name: parsed.name,
      amount: parsed.amount,
      unit: parsed.unit,
      ...(line.group ? { group: line.group } : {}),
      optional: parsed.optional,
    };
  });

  const steps: Step[] = raw.steps.map((step, index) => ({
    id: `s${index + 1}`,
    trackId: 't1',
    title: stepTitle(decodeEntities(step.text)),
    text: decodeEntities(step.text),
    // The wiki file name until the media stage copies it into our storage.
    ...(step.photo ? { photo: { file: step.photo } } : {}),
    process: 'other',
    attention: 'active',
    dependsOn: index === 0 ? [] : [`s${index}`],
    ingredientIds: [],
  }));

  const servings = readServings(raw.servingsText);
  if (servings === null) {
    doubts.push({ stage: 'normalize', kind: 'servingsMissing', detail: raw.servingsText ?? '' });
  }

  const recipe: Recipe = {
    id: record.id,
    authorId: BASE_AUTHOR_ID,
    title: raw.title,
    description: '',
    ...(raw.image ? { coverPhoto: raw.image } : {}),
    servings: servings ?? DEFAULT_SERVINGS,
    tags: [],
    visibility: 'public',
    locale: raw.locale,
    source: {
      type: 'api',
      provider: source.id,
      url: raw.pageUrl,
      license: source.license,
      attribution: source.name,
      modified: true,
    },
    ingredients,
    tracks: [{ id: 't1', kind: 'other', label: KITCHEN[raw.locale] }],
    steps,
  };
  return { recipe, doubts, unmatched };
};
