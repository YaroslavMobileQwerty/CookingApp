import { SOURCES, pageUrl } from './sources';
import type { RawIngredient, RawRecipe, RawStep, SourceId } from './types';
import {
  type ListItem,
  type Section,
  categories,
  cleanInline,
  fileName,
  galleries,
  inlineFiles,
  listItems,
  sections,
  templateParams,
} from './wikitext';

// Reads a recipe page of each source into `RawRecipe`s (one per variant). The markup each wiki
// uses was read from its pages on 06.12.2026; docs/02-architecture.md, «Конвеєр бази рецептів».

export interface WikiPage {
  title: string;
  wikitext: string;
  revisionId?: number;
}

export type ParseOutcome =
  | { ok: true; recipes: RawRecipe[] }
  | { ok: false; reason: 'not_a_recipe' | 'no_ingredients' | 'no_steps' };

const isHeader = (text: string): boolean => /:\s*$/.test(text) && !/\d/.test(text);

// Ingredient lines with their groups: a line ending in «:» names the group of the lines under it
// (deeper ones, or the following ones at the same depth until the next such line).
const groupedIngredients = (items: ListItem[], startGroup?: string): RawIngredient[] => {
  const result: RawIngredient[] = [];
  let group = startGroup;
  let groupDepth = 0;
  // Whether the group's lines sit deeper than its header; decided by the first line under it.
  let nested: boolean | undefined;
  for (const item of items) {
    const text = cleanInline(item.text);
    if (!text) continue;
    if (isHeader(text)) {
      group = text.replace(/:\s*$/, '').trim();
      groupDepth = item.depth;
      nested = undefined;
      continue;
    }
    if (group !== startGroup) {
      if (nested === undefined) nested = item.depth > groupDepth;
      else if (nested && item.depth <= groupDepth) group = startGroup;
    }
    result.push(group ? { line: text, group } : { line: text });
  }
  return result;
};

const words = (text: string): Set<string> =>
  new Set(
    text
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter(word => word.length > 2),
  );

// A gallery photo goes to the step its caption overlaps most, when the overlap is clear.
export const attachPhotos = (
  steps: RawStep[],
  photos: { file: string; caption: string }[],
): RawStep[] => {
  const result = steps.map(step => ({ ...step }));
  photos.forEach((photo, photoIndex) => {
    const caption = words(photo.caption);
    let best = -1;
    let bestScore = 0;
    result.forEach((step, index) => {
      if (step.photo) return;
      const text = words(step.text);
      const shared = [...caption].filter(word => text.has(word)).length;
      const score = caption.size === 0 ? 0 : shared / caption.size;
      if (score > bestScore) {
        best = index;
        bestScore = score;
      }
    });
    // No caption: photos in order of the steps, when there are as many as steps.
    if (caption.size === 0 && photos.length === result.length) best = photoIndex;
    else if (bestScore < 0.5) best = -1;
    const target = result[best];
    if (target && !target.photo) target.photo = photo.file;
  });
  return result;
};

const sectionGroup = (all: Section[], titles: RegExp): Section[] => {
  const start = all.findIndex(section => section.level > 0 && titles.test(section.title));
  if (start === -1) return [];
  const level = all[start]!.level;
  const end = all.findIndex((section, index) => index > start && section.level <= level);
  return all.slice(start, end === -1 ? undefined : end);
};

const base = (sourceId: SourceId, page: WikiPage) => {
  const source = SOURCES[sourceId];
  return {
    sourceId,
    pageTitle: page.title,
    pageUrl: pageUrl(source, page.title),
    locale: source.locale,
    categories: categories(page.wikitext),
    ...(page.revisionId !== undefined ? { revisionId: page.revisionId } : {}),
  };
};

const finish = (recipe: RawRecipe): ParseOutcome => {
  if (recipe.ingredients.length === 0) return { ok: false, reason: 'no_ingredients' };
  if (recipe.steps.length === 0) return { ok: false, reason: 'no_steps' };
  return { ok: true, recipes: [recipe] };
};

const parseKochwiki = (page: WikiPage): ParseOutcome => {
  const prefixes = SOURCES.kochwiki.filePrefixes;
  const params = templateParams(page.wikitext, ['Rezept']);
  if (!params) return { ok: false, reason: 'not_a_recipe' };
  const all = sections(page.wikitext);

  const ingredientSections = sectionGroup(all, /^Zutaten/i);
  const ingredients = ingredientSections.flatMap((section, index) =>
    groupedIngredients(listItems(section.body), index === 0 ? undefined : section.title),
  );

  const stepSections = sectionGroup(all, /^Zubereitung/i);
  const stepBody = stepSections.map(section => section.body).join('\n');
  const steps = listItems(stepBody.replace(/<gallery[\s\S]*?<\/gallery>/gi, ''))
    .map(item => ({ text: cleanInline(item.text) }))
    .filter(step => step.text);

  const image = params.bild ? fileName(params.bild, prefixes) : undefined;
  return finish({
    ...base('kochwiki', page),
    title: page.title,
    ...(params.menge ? { servingsText: cleanInline(params.menge) } : {}),
    ...(params.zeit ? { timeText: cleanInline(params.zeit) } : {}),
    ...(image && !/^kein[ _]bild/i.test(image) ? { image } : {}),
    ingredients,
    steps: attachPhotos(steps, galleries(stepBody, prefixes)),
  });
};

const parseWikibooks = (page: WikiPage): ParseOutcome => {
  const prefixes = SOURCES.wikibooks.filePrefixes;
  const params = templateParams(page.wikitext, ['Recipe summary', 'recipesummary']);
  if (!params) return { ok: false, reason: 'not_a_recipe' };
  const all = sections(page.wikitext);

  const ingredients = sectionGroup(all, /^Ingredients/i).flatMap((section, index) =>
    groupedIngredients(listItems(section.body), index === 0 ? undefined : section.title),
  );

  const stepBody = sectionGroup(all, /^(Procedure|Preparation|Method|Directions|Instructions)/i)
    .map(section => section.body)
    .join('\n');
  // Numbered steps are the house style; some pages still list them with bullets (marked
  // «procedure not correctly formatted» there), so bullets count when there is no number.
  const marker = /^#/m.test(stepBody) ? /^#+\s*(.*)$/ : /^\*\s*(.*)$/;
  const steps: RawStep[] = [];
  for (const line of stepBody.split('\n')) {
    const item = marker.exec(line);
    const files = inlineFiles(line, prefixes);
    if (item) {
      const text = cleanInline(item[1]!);
      if (text) steps.push(files[0] ? { text, photo: files[0] } : { text });
    } else if (files[0] && steps.length > 0 && !steps[steps.length - 1]!.photo) {
      // A picture placed under a step belongs to it.
      steps[steps.length - 1]!.photo = files[0];
    }
  }

  const image = params.image ? fileName(params.image, prefixes) : undefined;
  const servings = params.servings ?? params.yield;
  return finish({
    ...base('wikibooks', page),
    title: page.title.replace(/^Cookbook:\s*/i, ''),
    ...(servings ? { servingsText: cleanInline(servings) } : {}),
    ...(params.time ? { timeText: cleanInline(params.time) } : {}),
    ...(image ? { image } : {}),
    ingredients,
    steps,
  });
};

const NOT_A_VARIANT = /ingrediente|preparo|modo|dica|observa|veja|refer|ligações/i;

const parseWikilivros = (page: WikiPage): ParseOutcome => {
  const prefixes = SOURCES.wikilivros.filePrefixes;
  // Dish pages that only list recipes.
  if (/\{\{\s*Livro de receitas\/Lista/i.test(page.wikitext)) {
    return { ok: false, reason: 'not_a_recipe' };
  }
  const all = sections(page.wikitext);
  const variantStarts = all
    .map((section, index) => ({ section, index }))
    .filter(({ section }) => section.level === 2 && !NOT_A_VARIANT.test(section.title));
  const name = page.title.split('/').pop() ?? page.title;

  const parts =
    variantStarts.length > 1
      ? variantStarts.map(({ section, index }) => {
          const end = all.findIndex((other, at) => at > index && other.level <= 2);
          return { title: section.title, body: all.slice(index, end === -1 ? undefined : end) };
        })
      : [{ title: name, body: all }];

  const recipes = parts.flatMap(part => {
    const body = part.body.map(section => section.body).join('\n');
    const items = listItems(body);
    const ingredients = groupedIngredients(items.filter(item => item.marker === '*'));
    const steps = items
      .filter(item => item.marker === '#')
      .map(item => ({ text: cleanInline(item.text) }))
      .filter(step => step.text);
    const files = inlineFiles(body, prefixes);
    const outcome = finish({
      ...base('wikilivros', page),
      ...(parts.length > 1 ? { variant: part.title } : {}),
      title: part.title.replace(/\s*-\s*\d+\s*$/, '').trim() || name,
      ...(files[0] ? { image: files[0] } : {}),
      ingredients,
      steps,
    });
    return outcome.ok ? outcome.recipes : [];
  });
  if (recipes.length === 0) return { ok: false, reason: 'no_ingredients' };
  return { ok: true, recipes };
};

export const parsePage = (sourceId: SourceId, page: WikiPage): ParseOutcome => {
  switch (sourceId) {
    case 'kochwiki':
      return parseKochwiki(page);
    case 'wikibooks':
      return parseWikibooks(page);
    case 'wikilivros':
      return parseWikilivros(page);
  }
};
