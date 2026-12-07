import type { RecipeLocale } from '~/domain/recipe/types';

import { type Parallelizer, decompose } from './decompose';
import { type BaseStore, prepareRows } from './load';
import { type MediaStorage, copyMedia, usableLicense, withStoredMedia } from './media';
import type { Fetch, MediaWikiClient } from './mediawiki';
import { normalize } from './normalize';
import { parsePage } from './parse';
import { type ProductIndex, type QueuedName, queueNames } from './products';
import { type PipelineRecord, currentRecipe, newRecord } from './record';
import { passedReview, type ReviewSample, selectForReview } from './review';
import { type Translator, translateRecipeAll } from './translate';
import type { SourceId, StageName } from './types';

// The stages over a set of records. Each runner takes the records, does its stage for those that
// are ready and have no result yet, and returns them changed; saving is the caller's job, after
// every recipe, so a stopped run loses at most one.

export interface WorkStore {
  all: () => Promise<PipelineRecord[]>;
  save: (record: PipelineRecord) => Promise<void>;
  queue: () => Promise<QueuedName[]>;
  saveQueue: (queue: QueuedName[]) => Promise<void>;
}

export interface Log {
  info: (message: string) => void;
}

const now = () => new Date().toISOString();

const fail = (record: PipelineRecord, stage: StageName, error: unknown): PipelineRecord => ({
  ...record,
  errors: [
    ...record.errors,
    { stage, message: error instanceof Error ? error.message : String(error), at: now() },
  ],
});

// A stage that went through this time forgets its earlier failures.
const passed = (record: PipelineRecord, stage: StageName): PipelineRecord['errors'] =>
  record.errors.filter(error => error.stage !== stage);

// Stage 1: pages of a category into raw records. A page already collected is skipped.
// Drafts in user space are listed in categories too; they are not published recipes.
const USER_PAGE =
  /^(User|Benutzer|Benutzerin|Usuário|Usuária|Utilizador|Utilizadora)( talk| Diskussão| Diskussion)?:/i;
const TITLES_PER_RECIPE = 4;
const MAX_TITLES = 500;
const PAGE_BATCH = 10;

export const collect = async (
  sourceId: SourceId,
  category: string,
  limit: number,
  wiki: MediaWikiClient,
  store: WorkStore,
  log: Log,
): Promise<{ added: number; skipped: Record<string, number> }> => {
  // `limit` counts recipes, so more titles are listed than needed: many pages are no recipe.
  const listed = await wiki.categoryPages(
    category,
    Math.min(MAX_TITLES, limit * TITLES_PER_RECIPE),
  );
  return collectPages(sourceId, listed, limit, wiki, store, log);
};

// The same for a list of page titles (`collect <source> --titles <file>`), e.g. the pages of a
// big category that have a picture.
export const collectPages = async (
  sourceId: SourceId,
  listed: string[],
  limit: number,
  wiki: MediaWikiClient,
  store: WorkStore,
  log: Log,
): Promise<{ added: number; skipped: Record<string, number> }> => {
  const known = new Set((await store.all()).map(record => record.raw.pageTitle));
  const titles = listed.filter(title => !known.has(title)).filter(title => !USER_PAGE.test(title));
  const skipped: Record<string, number> = {};
  let added = 0;
  for (let start = 0; start < titles.length && added < limit; start += PAGE_BATCH) {
    for (const page of await wiki.pages(titles.slice(start, start + PAGE_BATCH))) {
      if (added >= limit) break;
      const outcome = parsePage(sourceId, page);
      if (!outcome.ok) {
        skipped[outcome.reason] = (skipped[outcome.reason] ?? 0) + 1;
        log.info(`skip ${page.title}: ${outcome.reason}`);
        continue;
      }
      for (const raw of outcome.recipes.slice(0, limit - added)) {
        await store.save(newRecord(raw));
        added += 1;
      }
    }
  }
  return { added, skipped };
};

// `again`: after the catalogue grew, normalize every recipe that is not laid out yet once more,
// so its ingredients link to the new products, and rebuild the queue from all recipes. A laid-out
// recipe keeps its ingredients; it only counts towards the queue.
export const runNormalize = async (
  store: WorkStore,
  products: ProductIndex,
  log: Log,
  { again = false }: { again?: boolean } = {},
) => {
  let queue = again ? [] : await store.queue();
  let done = 0;
  for (const record of await store.all()) {
    if (record.normalized && !again) continue;
    const result = normalize(record, products);
    queue = queueNames(queue, result.unmatched, record.id);
    if (record.decomposed) continue;
    await store.save({
      ...record,
      normalized: result.recipe,
      doubts: [...record.doubts.filter(doubt => doubt.stage !== 'normalize'), ...result.doubts],
    });
    done += 1;
  }
  await store.saveQueue(queue);
  log.info(`normalize: ${done}`);
  return done;
};

// `ready`: whether this recipe can be done now; the `claude-session` provider only has answers
// for some of them at a time.
export type Ready = (record: PipelineRecord) => boolean | Promise<boolean>;

export const runDecompose = async (
  store: WorkStore,
  parallelize: Parallelizer,
  providerId: string,
  log: Log,
  ready: Ready = () => true,
) => {
  let done = 0;
  for (const record of await store.all()) {
    if (!record.normalized || record.decomposed) continue;
    if (!(await ready(record))) continue;
    try {
      const servingsUnknown = record.doubts.some(doubt => doubt.kind === 'servingsMissing');
      const result = await decompose(record.normalized, parallelize, { servingsUnknown });
      await store.save({
        ...record,
        decomposed: { recipe: result.recipe, uncertain: result.uncertain, provider: providerId },
        errors: passed(record, 'decompose'),
        doubts: [...record.doubts.filter(doubt => doubt.stage !== 'decompose'), ...result.doubts],
      });
      done += 1;
    } catch (error) {
      await store.save(fail(record, 'decompose', error));
      log.info(`decompose failed ${record.id}: ${String(error)}`);
    }
  }
  log.info(`decompose: ${done}`);
  return done;
};

// Before any AI work: whether the cover the page names can be copied at all. `load` refuses a
// recipe without a cover, so a recipe whose cover is missing or not under a usable licence is
// not worth laying out.
export const runCoverCheck = async (
  store: WorkStore,
  wiki: (sourceId: SourceId) => MediaWikiClient,
  log: Log,
) => {
  const records = (await store.all()).filter(record => !record.coverCheck);
  const bySource = new Map<SourceId, PipelineRecord[]>();
  records.forEach(record =>
    bySource.set(record.raw.sourceId, [...(bySource.get(record.raw.sourceId) ?? []), record]),
  );
  let usable = 0;
  for (const [sourceId, group] of bySource) {
    const names = [
      ...new Set(group.flatMap(record => (record.raw.image ? [record.raw.image] : []))),
    ];
    const infos = new Map(
      (names.length > 0 ? await wiki(sourceId).files(names) : []).map(info => [
        info.name.replace(/_/g, ' '),
        info,
      ]),
    );
    for (const record of group) {
      const info = record.raw.image ? infos.get(record.raw.image.replace(/_/g, ' ')) : undefined;
      const ok = usableLicense(info?.license);
      if (ok) usable += 1;
      await store.save({
        ...record,
        coverCheck: {
          usable: ok,
          ...(info?.license ? { license: info.license } : {}),
          at: now(),
        },
      });
    }
  }
  log.info(`covers: ${usable} usable of ${records.length}`);
  return usable;
};

export const runSelectForReview = async (store: WorkStore, sample: ReviewSample, seed: number) => {
  const records = await store.all();
  const selection = selectForReview(records, sample, seed);
  const at = now();
  for (const record of records) {
    if (selection.pending.includes(record.id)) {
      await store.save({ ...record, review: { status: 'pending', at } });
    } else if (selection.skipped.includes(record.id)) {
      await store.save({ ...record, review: { status: 'skipped', at } });
    }
  }
  return selection;
};

export const decideReview = async (
  store: WorkStore,
  id: string,
  status: 'approved' | 'rejected',
  note?: string,
): Promise<boolean> => {
  const record = (await store.all()).find(item => item.id === id);
  if (!record?.decomposed) return false;
  await store.save({ ...record, review: { status, at: now(), ...(note ? { note } : {}) } });
  return true;
};

export const runTranslate = async (
  store: WorkStore,
  translator: Translator,
  log: Log,
  ready: Ready = () => true,
) => {
  let done = 0;
  for (const record of await store.all()) {
    const recipe = record.decomposed?.recipe;
    if (!recipe || !passedReview(record) || record.translations) continue;
    if (!(await ready(record))) continue;
    try {
      const results = await translateRecipeAll(recipe, translator);
      const translations: PipelineRecord['translations'] = {};
      for (const [locale, value] of Object.entries(results) as [
        RecipeLocale,
        NonNullable<(typeof results)[RecipeLocale]>,
      ][]) {
        translations[locale] = { ...value, provider: translator.id };
      }
      await store.save({ ...record, translations, errors: passed(record, 'translate') });
      done += 1;
    } catch (error) {
      await store.save(fail(record, 'translate', error));
      log.info(`translate failed ${record.id}: ${String(error)}`);
    }
  }
  log.info(`translate: ${done}`);
  return done;
};

export const runMedia = async (
  store: WorkStore,
  wiki: (sourceId: SourceId) => MediaWikiClient,
  fetch: Fetch,
  storage: MediaStorage,
  log: Log,
) => {
  let done = 0;
  for (const record of await store.all()) {
    const recipe = record.decomposed?.recipe;
    if (!recipe || !passedReview(record) || record.media) continue;
    try {
      const result = await copyMedia(recipe, wiki(record.raw.sourceId), fetch, storage);
      await store.save({
        ...record,
        media: {
          ...(result.cover ? { cover: result.cover } : {}),
          steps: result.steps,
          dropped: result.dropped,
        },
        doubts: [...record.doubts.filter(doubt => doubt.stage !== 'media'), ...result.doubts],
        errors: passed(record, 'media'),
      });
      done += 1;
    } catch (error) {
      await store.save(fail(record, 'media', error));
    }
  }
  log.info(`media: ${done}`);
  return done;
};

export interface LoadOptions {
  // Translations from these providers are stand-ins and never reach the live base.
  refusedProviders: string[];
}

export const runLoad = async (
  store: WorkStore,
  base: BaseStore,
  options: LoadOptions,
  log: Log,
): Promise<{ loaded: number; held: Record<string, string[]> }> => {
  let loaded = 0;
  const held: Record<string, string[]> = {};
  for (const record of await store.all()) {
    const recipe = currentRecipe(record);
    if (!recipe || !passedReview(record) || !record.media || record.loadedAt) continue;
    const ready = withStoredMedia(recipe, record.media);
    const check = prepareRows(ready, record.media.cover);
    if (!check.ok) {
      held[record.id] = check.problems;
      continue;
    }
    const translations = Object.values(record.translations ?? {})
      .filter(item => item && item.problems.length === 0)
      .filter(item => item && !options.refusedProviders.includes(item.provider))
      .map(item => item!.translation);
    try {
      await base.saveRecipe(check.rows, translations);
      await store.save({ ...record, loadedAt: now(), errors: passed(record, 'load') });
      loaded += 1;
    } catch (error) {
      await store.save(fail(record, 'load', error));
      held[record.id] = [String(error)];
    }
  }
  log.info(`load: ${loaded}, held ${Object.keys(held).length}`);
  return { loaded, held };
};

export interface Status {
  total: number;
  byStage: Record<string, number>;
  bySource: Record<string, { collected: number; loaded: number }>;
  coversUsable: number;
  reviewPending: number;
  rejected: number;
  errors: number;
}

export const status = (records: PipelineRecord[]): Status => ({
  total: records.length,
  byStage: {
    collected: records.length,
    normalized: records.filter(record => record.normalized).length,
    decomposed: records.filter(record => record.decomposed).length,
    passedReview: records.filter(passedReview).length,
    translated: records.filter(record => record.translations).length,
    media: records.filter(record => record.media).length,
    loaded: records.filter(record => record.loadedAt).length,
  },
  bySource: records.reduce<Status['bySource']>((all, record) => {
    const entry = all[record.raw.sourceId] ?? { collected: 0, loaded: 0 };
    entry.collected += 1;
    if (record.loadedAt) entry.loaded += 1;
    return { ...all, [record.raw.sourceId]: entry };
  }, {}),
  coversUsable: records.filter(record => record.coverCheck?.usable).length,
  reviewPending: records.filter(record => record.review?.status === 'pending').length,
  rejected: records.filter(record => record.review?.status === 'rejected').length,
  errors: records.filter(record => record.errors.length > 0).length,
});
