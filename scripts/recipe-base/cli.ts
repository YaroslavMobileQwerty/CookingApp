import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { createClient } from '@supabase/supabase-js';

import { createProvider } from '../../supabase/functions/ai/provider';
import { runParallelize } from '../../supabase/functions/ai/parallelize';
import { runTranslate as translateWithModel } from '../../supabase/functions/ai/translate';
import type { Parallelizer } from './decompose';
import { type BaseStore, type TableClient, createBaseStore } from './load';
import type { MediaStorage } from './media';
import { type Fetch, createMediaWikiClient, userAgent } from './mediawiki';
import {
  collect,
  collectPages,
  decideReview,
  runCoverCheck,
  runDecompose,
  runLoad,
  runMedia,
  runNormalize,
  runSelectForReview,
  runTranslate,
  status,
} from './pipeline';
import { type CatalogProduct, buildProductIndex, validateCatalog } from './products';
import {
  REVIEW_SAMPLE_PERCENT,
  ownerSample,
  ownerSheet,
  passedReview,
  reviewSheet,
} from './review';
import { SOURCES } from './sources';
import {
  SESSION_PROVIDER,
  catalogTask,
  checkDecomposeAnswer,
  checkTranslateAnswers,
  decomposeTask,
  diskAnswers,
  hasDecomposeAnswer,
  hasTranslateAnswers,
  mergeCatalog,
  sessionFolders,
  sessionParallelizer,
  sessionProvider,
  sessionTranslator,
  taskPath,
  translateTasks,
  writeTask,
} from './session';
import { encodePhoto } from '../media/encode';
import { type Translator, mockTranslator } from './translate';
import type { SourceId } from './types';
import { createWorkStore } from './workStore';

// `node scripts/recipe-base/run.mjs <command>`; the commands are listed in USAGE. Settings come
// from the environment (`.env.local` is read when present):
//   RECIPE_BASE_AI_PROVIDER    provider name for the parallelizer, as in `ai_settings` (mock),
//                              e.g. `openai:<model>` with OPENAI_API_KEY, `gemini:<model>` with
//                              GEMINI_API_KEY, or `claude-session`: a Claude Code session answers
//                              through files (`tasks`, then `work/answers/`; session.ts)
//   RECIPE_BASE_WORK           the work folder (scripts/recipe-base/work)
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   for `media`, `load` and `load-catalog` (the project's
//                              secret key, `sb_secret_…`, or the legacy service_role key)
//   RECIPE_BASE_CONTACT        contact for the Wikimedia User-Agent (an email address or a site)
// The service key is used only here, on the machine that runs the pipeline; it never reaches the
// app.

const USAGE = `recipe-base pipeline

  collect <kochwiki|wikibooks|wikilivros> <category> [--limit 20]
  collect <kochwiki|wikibooks|wikilivros> --titles <file> [--limit 20]   one page title a line
  normalize [--again]          --again: relink recipes not laid out yet after the catalogue grew
  covers                       check each page's cover licence before any AI work
  tasks decompose|translate    write task files for the claude-session provider
  tasks catalog                write the product queue as a catalogue task
  answers check decompose|translate [<id> …]   check answers without saving
  catalog import               merge work/answers/catalog.json into the catalogue
  decompose
  review select [--percent 10 | --sample <n>] [--seed 1]
  review sheet
  review owner-sheet [--percent 10 | --sample <n>] [--seed 1] [--out <file>]
  review approve <id>
  review reject <id> --note "<why>"
  translate
  media [--dry-run]
  load [--dry-run]
  load-catalog
  catalog check
  status`;

const here = dirname(fileURLToPath(import.meta.url));
const WORK = process.env.RECIPE_BASE_WORK ?? join(here, 'work');
const CATALOG = join(here, 'catalog', 'products.json');
const FOLDERS = sessionFolders(WORK);
const CATALOG_ANSWER = join(FOLDERS.answers, 'catalog.json');
const providerName = () => process.env.RECIPE_BASE_AI_PROVIDER ?? 'mock';
const isSession = () => providerName() === SESSION_PROVIDER;
const PAUSE_MS = 500;

const log = { info: (message: string) => console.log(message) };
const wait = () => new Promise<void>(resolve => setTimeout(resolve, PAUSE_MS));
const httpFetch = globalThis.fetch as unknown as Fetch;

// File downloads (upload.wikimedia.org refuses requests without a descriptive User-Agent and
// throttles bursts): the same User-Agent and pause as the API client.
const fileFetch: Fetch = async (url, init) => {
  await wait();
  return httpFetch(url, {
    ...init,
    headers: { 'User-Agent': userAgent(process.env.RECIPE_BASE_CONTACT), ...init?.headers },
  });
};

const wikiFor = (sourceId: SourceId) =>
  createMediaWikiClient(SOURCES[sourceId], httpFetch, wait, process.env.RECIPE_BASE_CONTACT);

const readCatalog = async (): Promise<CatalogProduct[]> =>
  JSON.parse(await readFile(CATALOG, 'utf8')) as CatalogProduct[];

const supabase = () => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (in .env.local) first.');
  }
  return createClient(url, key, { auth: { persistSession: false } });
};

const tableClient = (): TableClient => {
  const client = supabase();
  return {
    upsert: async (table, rows, onConflict) => {
      if (rows.length === 0) return;
      const { error } = await client.from(table).upsert(rows as never[], { onConflict });
      if (error) throw new Error(`${table}: ${error.message}`);
    },
    deleteWhere: async (table, column, value) => {
      const { error } = await client.from(table).delete().eq(column, value);
      if (error) throw new Error(`${table}: ${error.message}`);
    },
  };
};

const storage = (dryRun: boolean): MediaStorage => {
  if (dryRun) {
    return { upload: async path => log.info(`(dry run) would upload ${path}`) };
  }
  const client = supabase();
  return {
    encode: encodePhoto,
    upload: async (path, bytes, contentType) => {
      const { error } = await client.storage
        .from('recipe-media')
        .upload(path, bytes, { contentType, upsert: true });
      if (error) throw new Error(`upload ${path}: ${error.message}`);
    },
  };
};

const dryBase: BaseStore = {
  saveProducts: async catalog => log.info(`(dry run) ${catalog.length} products`),
  saveRecipe: async (rows, translations) =>
    log.info(`(dry run) ${rows.recipe.title}: ${translations.length} translations`),
};

const parallelizer = (): { run: Parallelizer; id: string } => {
  if (isSession())
    return { id: SESSION_PROVIDER, run: sessionParallelizer(sessionProvider(FOLDERS)) };
  const name = providerName();
  // A real provider (`openai:<model>`, `gemini:<model>`) reads its key from `.env.local`.
  const provider = createProvider(name, { env: key => process.env[key], fetch });
  if (!provider) throw new Error(`No AI provider «${name}», or its key is not set`);
  return {
    id: provider.id,
    run: (recipe, options) =>
      runParallelize({ kind: 'recipe', recipe, ...options }, provider, {
        recipeId: recipe.id,
        authorId: recipe.authorId,
      }),
  };
};

// The server's translation task with the same provider. The second pass (a reader's check) has
// no model task yet, so it finds nothing; the number and coverage checks still run.
const translator = (): Translator => {
  if (isSession()) return sessionTranslator(sessionProvider(FOLDERS));
  const name = providerName();
  if (name === 'mock') return mockTranslator;
  const provider = createProvider(name, { env: key => process.env[key], fetch });
  if (!provider) throw new Error(`No AI provider «${name}», or its key is not set`);
  return {
    id: provider.id,
    translate: (recipe, locale) => translateWithModel({ recipe, target: locale }, provider),
    review: async () => [],
  };
};

const main = async () => {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      limit: { type: 'string', default: '20' },
      sample: { type: 'string' },
      percent: { type: 'string' },
      seed: { type: 'string', default: '1' },
      note: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
      again: { type: 'boolean', default: false },
      titles: { type: 'string' },
      out: { type: 'string' },
    },
  });
  const [command, ...rest] = positionals;
  const store = createWorkStore(WORK);
  const dryRun = values['dry-run'] ?? false;
  // A dry run reports what it would do and saves nothing: a saved `media` or `loadedAt` would make
  // the real run skip the recipe.
  const stageStore = dryRun ? { ...store, save: async () => undefined } : store;

  switch (command) {
    case 'collect': {
      const [sourceId, category] = rest as [SourceId | undefined, string | undefined];
      if (!sourceId || !(sourceId in SOURCES) || (!category && !values.titles)) break;
      const wiki = wikiFor(sourceId);
      const result = values.titles
        ? await collectPages(
            sourceId,
            (await readFile(values.titles, 'utf8'))
              .split('\n')
              .map(line => line.trim())
              .filter(Boolean),
            Number(values.limit),
            wiki,
            store,
            log,
          )
        : await collect(sourceId, category!, Number(values.limit), wiki, store, log);
      log.info(`collected ${result.added}; skipped ${JSON.stringify(result.skipped)}`);
      return;
    }
    case 'normalize':
      await runNormalize(store, buildProductIndex(await readCatalog()), log, {
        again: values.again ?? false,
      });
      return;
    case 'covers':
      await runCoverCheck(store, wikiFor, log);
      return;
    case 'tasks': {
      const [kind] = rest;
      const records = await store.all();
      if (kind === 'decompose') {
        let written = 0;
        for (const record of records) {
          // Only recipes whose cover can be used are worth laying out (`covers` first).
          if (record.decomposed || !record.coverCheck?.usable) continue;
          const task = decomposeTask(record, FOLDERS);
          if (!task) continue;
          await writeTask(taskPath(FOLDERS, 'decompose', record.id), task);
          written += 1;
        }
        log.info(`decompose tasks: ${written} → ${join(FOLDERS.tasks, 'decompose')}`);
        return;
      }
      if (kind === 'translate') {
        const catalog = await readCatalog();
        let written = 0;
        for (const record of records) {
          if (record.translations || !passedReview(record)) continue;
          for (const task of translateTasks(record, catalog, FOLDERS)) {
            await writeTask(taskPath(FOLDERS, 'translate', task.id, task.target), task);
            written += 1;
          }
        }
        log.info(`translate tasks: ${written} → ${join(FOLDERS.tasks, 'translate')}`);
        return;
      }
      if (kind === 'catalog') {
        const path = join(FOLDERS.tasks, 'catalog.json');
        await writeTask(
          path,
          catalogTask(await readCatalog(), await store.queue(), CATALOG_ANSWER),
        );
        log.info(`catalog task → ${path}`);
        return;
      }
      break;
    }
    case 'answers': {
      const [action, kind, ...ids] = rest;
      if (action !== 'check' || (kind !== 'decompose' && kind !== 'translate')) break;
      const provider = sessionProvider(FOLDERS);
      const records = (await store.all()).filter(
        record => ids.length === 0 || ids.includes(record.id),
      );
      let bad = 0;
      let good = 0;
      for (const record of records) {
        if (kind === 'decompose') {
          if (record.decomposed || !(await hasDecomposeAnswer(FOLDERS, record.id))) continue;
          const check = await checkDecomposeAnswer(record, provider);
          if (check.ok) good += 1;
          else {
            bad += 1;
            log.info(`${record.id}: ${check.error}`);
          }
        } else {
          const recipe = record.decomposed?.recipe;
          if (!recipe || record.translations) continue;
          if (!(await hasTranslateAnswers(FOLDERS, recipe))) continue;
          const problems = await checkTranslateAnswers(recipe, provider);
          if (Object.keys(problems).length === 0) good += 1;
          else {
            bad += 1;
            log.info(`${record.id}: ${JSON.stringify(problems)}`);
          }
        }
      }
      log.info(`answers ${kind}: ${good} ok, ${bad} with problems`);
      process.exitCode = bad === 0 ? 0 : 1;
      return;
    }
    case 'decompose': {
      const { run, id } = parallelizer();
      await runDecompose(
        store,
        run,
        id,
        log,
        isSession() ? record => hasDecomposeAnswer(FOLDERS, record.id) : undefined,
      );
      return;
    }
    case 'review': {
      const [action, id] = rest;
      if (action === 'select') {
        const sample =
          values.sample === undefined
            ? { percent: Number(values.percent ?? REVIEW_SAMPLE_PERCENT) }
            : { count: Number(values.sample) };
        const selection = await runSelectForReview(store, sample, Number(values.seed));
        log.info(`pending ${selection.pending.length}, passed ${selection.skipped.length}`);
        return;
      }
      if (action === 'sheet') {
        const pending = (await store.all()).filter(record => record.review?.status === 'pending');
        const path = join(WORK, 'review.md');
        await writeFile(path, reviewSheet(pending));
        log.info(`${pending.length} recipes → ${path}`);
        return;
      }
      if (action === 'owner-sheet') {
        const sample =
          values.sample === undefined
            ? { percent: Number(values.percent ?? REVIEW_SAMPLE_PERCENT) }
            : { count: Number(values.sample) };
        const picked = ownerSample(await store.all(), sample, Number(values.seed));
        const path = values.out ?? join(WORK, 'owner-review.md');
        await writeFile(path, ownerSheet(picked));
        log.info(`${picked.length} recipes → ${path}`);
        return;
      }
      if ((action === 'approve' || action === 'reject') && id) {
        const ok = await decideReview(
          store,
          id,
          action === 'approve' ? 'approved' : 'rejected',
          values.note,
        );
        log.info(
          ok
            ? `${id}: ${action === 'approve' ? 'approved' : 'rejected'}`
            : `${id}: not found or not laid out yet`,
        );
        return;
      }
      break;
    }
    case 'translate':
      await runTranslate(
        store,
        translator(),
        log,
        isSession()
          ? record =>
              record.decomposed ? hasTranslateAnswers(FOLDERS, record.decomposed.recipe) : false
          : undefined,
      );
      return;
    case 'media':
      await runMedia(
        stageStore,
        sourceId =>
          createMediaWikiClient(
            SOURCES[sourceId],
            httpFetch,
            wait,
            process.env.RECIPE_BASE_CONTACT,
          ),
        fileFetch,
        storage(dryRun),
        log,
      );
      return;
    case 'load': {
      const result = await runLoad(
        stageStore,
        dryRun ? dryBase : createBaseStore(tableClient()),
        { refusedProviders: ['mock'] },
        log,
      );
      Object.entries(result.held).forEach(([id, problems]) =>
        log.info(`held ${id}: ${problems.join('; ')}`),
      );
      return;
    }
    case 'load-catalog': {
      const catalog = await readCatalog();
      const problems = validateCatalog(catalog);
      if (problems.length > 0) throw new Error(problems.join('\n'));
      await createBaseStore(tableClient()).saveProducts(catalog);
      log.info(`products: ${catalog.length}`);
      return;
    }
    case 'catalog': {
      if (rest[0] === 'import') {
        const drafted = await diskAnswers.read(CATALOG_ANSWER);
        if (!Array.isArray(drafted)) throw new Error(`no catalogue answer at ${CATALOG_ANSWER}`);
        const merged = mergeCatalog(await readCatalog(), drafted as CatalogProduct[]);
        if (merged.problems.length > 0) {
          log.info(merged.problems.join('\n'));
          process.exitCode = 1;
          return;
        }
        await writeFile(CATALOG, `${JSON.stringify(merged.catalog, null, 2)}\n`);
        log.info(`catalogue: ${merged.catalog.length} products`);
        return;
      }
      const problems = validateCatalog(await readCatalog());
      log.info(problems.length === 0 ? 'catalogue OK' : problems.join('\n'));
      process.exitCode = problems.length === 0 ? 0 : 1;
      return;
    }
    case 'status':
      log.info(JSON.stringify(status(await store.all()), null, 2));
      return;
  }
  console.log(USAGE);
  process.exitCode = 1;
};

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
