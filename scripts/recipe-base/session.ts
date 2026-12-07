import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { ParallelizeRequest } from '~/domain/ai/parallelize';
import type { TranslateRequest } from '~/domain/ai/translate';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { PRODUCT_TAGS } from '~/domain/products/catalog';
import { DEPARTMENTS } from '~/domain/shopping/departments';
import { UNITS } from '~/domain/units/types';

import { PARALLELIZE_SYSTEM, runParallelize } from '../../supabase/functions/ai/parallelize';
import type { ModelProvider } from '../../supabase/functions/ai/provider';
import { TRANSLATE_SYSTEM, runTranslate } from '../../supabase/functions/ai/translate';
import { type DecomposeResult, type Parallelizer, decompose } from './decompose';
import type { CatalogProduct, QueuedName } from './products';
import { validateCatalog } from './products';
import type { PipelineRecord } from './record';
import { type Translator, checkTranslation, targetLocales } from './translate';

// The `claude-session` provider: the AI parts of the pipeline done by a Claude Code session
// instead of a model API (owner's decision 06.12.2026: the first 200 recipes of the base are
// decomposed, translated and checked by Claude itself). The pipeline writes each task as a file
// under `work/tasks/`, the session writes its answer under `work/answers/`, and the answer is read
// back through the same server code a model answer goes through (`runParallelize`,
// `runTranslate`), so it meets exactly the same checks.

export const SESSION_PROVIDER = 'claude-session';

export type TaskKind = 'decompose' | 'translate';

export interface SessionFolders {
  tasks: string;
  answers: string;
}

export const sessionFolders = (work: string): SessionFolders => ({
  tasks: join(work, 'tasks'),
  answers: join(work, 'answers'),
});

const fileName = (id: string, locale?: RecipeLocale) =>
  locale ? `${id}.${locale}.json` : `${id}.json`;

export const taskPath = (
  folders: SessionFolders,
  kind: TaskKind,
  id: string,
  locale?: RecipeLocale,
) => join(folders.tasks, kind, fileName(id, locale));

export const answerPath = (
  folders: SessionFolders,
  kind: TaskKind,
  id: string,
  locale?: RecipeLocale,
) => join(folders.answers, kind, fileName(id, locale));

const writeJson = async (path: string, value: unknown) => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
};

export interface AnswerFiles {
  read: (path: string) => Promise<unknown | undefined>;
}

export const diskAnswers: AnswerFiles = {
  read: async path => {
    try {
      return JSON.parse(await readFile(path, 'utf8')) as unknown;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
    }
  },
};

// The plan as the session writes it: only what the parallelizer decides. Everything else of the
// answer is the linear recipe, as a model answer would echo it back.
export interface DecomposeAnswer {
  servings?: number;
  description?: string;
  difficulty?: Recipe['difficulty'];
  cuisine?: string;
  tags?: string[];
  tracks: Recipe['tracks'];
  steps: Recipe['steps'];
  uncertain?: unknown[];
}

// The translation as the session writes it; `recipeId` and `locale` come from the task.
export type TranslateAnswer = Record<string, unknown>;

export const assembleParallelizeAnswer = (input: ParallelizeRequest, answer: unknown): unknown => {
  if (input.kind !== 'recipe' || !answer || typeof answer !== 'object') return answer;
  const { uncertain = [], ...plan } = answer as DecomposeAnswer;
  return { recipe: { ...input.recipe, ...plan }, uncertain };
};

export const assembleTranslateAnswer = (input: TranslateRequest, answer: unknown): unknown =>
  answer && typeof answer === 'object'
    ? { ...(answer as object), recipeId: input.recipe.id, locale: input.target }
    : answer;

export class NoAnswerError extends Error {}

// A `ModelProvider` whose answers are the session's files.
export const sessionProvider = (
  folders: SessionFolders,
  files: AnswerFiles = diskAnswers,
): ModelProvider => ({
  id: SESSION_PROVIDER,
  generateJson: async task => {
    if (task.name === 'parallelize') {
      const input = task.input as ParallelizeRequest;
      if (input.kind !== 'recipe') throw new Error('claude-session lays out base recipes only');
      const path = answerPath(folders, 'decompose', input.recipe.id);
      const answer = await files.read(path);
      if (answer === undefined) throw new NoAnswerError(`no answer at ${path}`);
      return assembleParallelizeAnswer(input, answer);
    }
    if (task.name === 'translate') {
      const input = task.input as TranslateRequest;
      const path = answerPath(folders, 'translate', input.recipe.id, input.target);
      const answer = await files.read(path);
      if (answer === undefined) throw new NoAnswerError(`no answer at ${path}`);
      return assembleTranslateAnswer(input, answer);
    }
    throw new Error(`claude-session has no answers for «${task.name}»`);
  },
});

export const sessionParallelizer =
  (provider: ModelProvider): Parallelizer =>
  (recipe, options) =>
    runParallelize({ kind: 'recipe', recipe, ...options }, provider, {
      recipeId: recipe.id,
      authorId: recipe.authorId,
    });

// The reader's second pass is the session itself, reading each translation before it writes the
// answer; nothing more is found here. The coverage and number checks still run in the pipeline.
export const sessionTranslator = (provider: ModelProvider): Translator => ({
  id: SESSION_PROVIDER,
  translate: (recipe, locale) => runTranslate({ recipe, target: locale }, provider),
  review: async () => [],
});

const exists = async (files: AnswerFiles, path: string) => (await files.read(path)) !== undefined;

export const hasDecomposeAnswer = (folders: SessionFolders, id: string, files = diskAnswers) =>
  exists(files, answerPath(folders, 'decompose', id));

export const hasTranslateAnswers = async (
  folders: SessionFolders,
  recipe: Recipe,
  files = diskAnswers,
): Promise<boolean> => {
  for (const locale of targetLocales(recipe)) {
    if (!(await exists(files, answerPath(folders, 'translate', recipe.id, locale)))) return false;
  }
  return true;
};

// ---- Tasks -------------------------------------------------------------------------------------

export interface DecomposeTask {
  id: string;
  answer: string;
  system: string;
  servingsUnknown: boolean;
  // What the page said, for context: the lines the recipe was read from.
  source: { url: string; servingsText?: string; timeText?: string; ingredientLines: string[] };
  recipe: Recipe;
}

export const decomposeTask = (
  record: PipelineRecord,
  folders: SessionFolders,
): DecomposeTask | null => {
  if (!record.normalized) return null;
  return {
    id: record.id,
    answer: answerPath(folders, 'decompose', record.id),
    system: PARALLELIZE_SYSTEM,
    servingsUnknown: record.doubts.some(doubt => doubt.kind === 'servingsMissing'),
    source: {
      url: record.raw.pageUrl,
      ...(record.raw.servingsText ? { servingsText: record.raw.servingsText } : {}),
      ...(record.raw.timeText ? { timeText: record.raw.timeText } : {}),
      ingredientLines: record.raw.ingredients.map(item => item.line),
    },
    recipe: record.normalized,
  };
};

export interface TranslateTask {
  id: string;
  target: RecipeLocale;
  answer: string;
  system: string;
  // The catalogue's name for each linked ingredient in the target language.
  productNames: Record<string, string>;
  recipe: Recipe;
}

export const translateTasks = (
  record: PipelineRecord,
  catalog: CatalogProduct[],
  folders: SessionFolders,
): TranslateTask[] => {
  const recipe = record.decomposed?.recipe;
  if (!recipe) return [];
  const byId = new Map(catalog.map(product => [product.id, product]));
  return targetLocales(recipe).map(target => ({
    id: recipe.id,
    target,
    answer: answerPath(folders, 'translate', recipe.id, target),
    system: TRANSLATE_SYSTEM,
    productNames: Object.fromEntries(
      recipe.ingredients.flatMap(item => {
        const name = item.productId ? byId.get(item.productId)?.names[target]?.name : undefined;
        return name ? [[item.id, name]] : [];
      }),
    ),
    recipe,
  }));
};

export const writeTask = (path: string, task: unknown) => writeJson(path, task);

// ---- Checking an answer without touching the record ---------------------------------------------

export type AnswerCheck = { ok: true; result: DecomposeResult } | { ok: false; error: string };

export const checkDecomposeAnswer = async (
  record: PipelineRecord,
  provider: ModelProvider,
): Promise<AnswerCheck> => {
  if (!record.normalized) return { ok: false, error: 'not normalized' };
  try {
    const servingsUnknown = record.doubts.some(doubt => doubt.kind === 'servingsMissing');
    const result = await decompose(record.normalized, sessionParallelizer(provider), {
      servingsUnknown,
    });
    const drift = result.doubts.filter(doubt => doubt.kind !== 'servingsEstimated');
    if (drift.length > 0) {
      return {
        ok: false,
        error: drift
          .map(doubt => `${doubt.kind}${doubt.targetId ? ` ${doubt.targetId}` : ''}`)
          .join(', '),
      };
    }
    return { ok: true, result };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
};

export const checkTranslateAnswers = async (
  recipe: Recipe,
  provider: ModelProvider,
): Promise<Partial<Record<RecipeLocale, string>>> => {
  const problems: Partial<Record<RecipeLocale, string>> = {};
  for (const locale of targetLocales(recipe)) {
    try {
      const translation = await runTranslate({ recipe, target: locale }, provider);
      const left = checkTranslation(recipe, translation);
      if (left.length > 0) problems[locale] = left.join(', ');
    } catch (error) {
      problems[locale] = error instanceof Error ? error.message : String(error);
    }
  }
  return problems;
};

// ---- Product catalogue ---------------------------------------------------------------------------

export interface CatalogTask {
  system: string;
  departments: readonly string[];
  tags: readonly string[];
  units: readonly string[];
  answer: string;
  known: { id: string; names: CatalogProduct['names'] }[];
  queue: QueuedName[];
}

export const CATALOG_SYSTEM = [
  'Draft products for the shopping-list catalogue from ingredient names that recipes use.',
  'Answer with a JSON array of products:',
  '{ id, department, default_unit, tags, names: { uk, en, de, pt } },',
  'each name { name, aliases[] }.',
  '- One product per thing a person buys in a shop; forms of it (chopped, fresh, large) are not',
  '  separate products. Add the recipe spellings that should find it as aliases.',
  '- `id`: lowercase English words joined by hyphens.',
  '- `department`: one of the given codes.',
  '- `default_unit`: one of the given units, the one a home cook measures it in most often',
  '  (eggs pcs, flour g, milk ml, oil tbsp, salt pinch); no cups and no «toTaste».',
  '- `tags`: what it is made of, from the given tags (meat, pork, fish, dairy, gluten, nuts…);',
  '  [] when none applies.',
  '- Names in the usual shop words of each language; pt is Brazilian Portuguese.',
  '- Leave out names that are not something to buy (water, a dish made earlier in the recipe).',
].join('\n');

export const catalogTask = (
  catalog: CatalogProduct[],
  queue: QueuedName[],
  answer: string,
): CatalogTask => ({
  system: CATALOG_SYSTEM,
  departments: DEPARTMENTS,
  tags: PRODUCT_TAGS,
  units: UNITS,
  answer,
  known: catalog.map(product => ({ id: product.id, names: product.names })),
  queue,
});

// The session's products added to the catalogue: new ids are appended, a known id gets the new
// aliases. Departments must be the decided ones (Т51).
export const mergeCatalog = (
  catalog: CatalogProduct[],
  drafted: CatalogProduct[],
): { catalog: CatalogProduct[]; problems: string[] } => {
  const problems: string[] = [];
  const departments = new Set<string>(DEPARTMENTS);
  const next = catalog.map(product => ({
    ...product,
    names: Object.fromEntries(
      Object.entries(product.names).map(([locale, names]) => [
        locale,
        { name: names.name, aliases: [...names.aliases] },
      ]),
    ) as CatalogProduct['names'],
  }));
  const byId = new Map(next.map(product => [product.id, product]));
  for (const product of drafted) {
    if (!departments.has(product.department)) {
      problems.push(`${product.id}: department «${product.department}»`);
      continue;
    }
    const known = byId.get(product.id);
    if (known && product.tags) known.tags = [...new Set([...(known.tags ?? []), ...product.tags])];
    if (known && !known.default_unit) known.default_unit = product.default_unit;
    if (!known) {
      const added = {
        id: product.id,
        department: product.department,
        default_unit: product.default_unit,
        names: product.names,
        ...(product.tags ? { tags: product.tags } : {}),
      };
      next.push(added);
      byId.set(added.id, added);
      continue;
    }
    for (const [locale, names] of Object.entries(product.names) as [
      RecipeLocale,
      { name: string; aliases: string[] },
    ][]) {
      const current = known.names[locale];
      if (!current) {
        known.names[locale] = names;
        continue;
      }
      const all = new Set(current.aliases.map(alias => alias.toLowerCase()));
      for (const alias of [names.name, ...names.aliases]) {
        if (alias.toLowerCase() !== current.name.toLowerCase() && !all.has(alias.toLowerCase())) {
          current.aliases.push(alias);
          all.add(alias.toLowerCase());
        }
      }
    }
  }
  return { catalog: next, problems: [...problems, ...validateCatalog(next)] };
};
