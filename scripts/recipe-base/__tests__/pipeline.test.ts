import { validateRecipe } from '~/domain/recipe/validate';

import { runParallelize } from '../../../supabase/functions/ai/parallelize';
import { createProvider } from '../../../supabase/functions/ai/provider';
import type { Parallelizer } from '../decompose';
import type { BaseStore } from '../load';
import { type Fetch, createMediaWikiClient, filePageTerms } from '../mediawiki';
import {
  collect,
  collectPages,
  decideReview,
  runDecompose,
  runLoad,
  runMedia,
  runCoverCheck,
  runNormalize,
  runSelectForReview,
  runTranslate,
  status,
} from '../pipeline';
import { buildProductIndex, type CatalogProduct } from '../products';
import { recipeIdFor } from '../record';
import { reviewSheet } from '../review';
import { SOURCES } from '../sources';
import { mockTranslator } from '../translate';
import type { SourceId } from '../types';
import { memoryWorkStore } from '../workStore';
import { FILE_INFO, KOCHWIKI_NO_IMAGE, KOCHWIKI_PAGE } from './fixtures';

const log = { info: jest.fn() };

const PAGES = [
  { title: 'Benutzer:Koch/Entwurf', wikitext: '{{Rezept}}' },
  KOCHWIKI_PAGE,
  KOCHWIKI_NO_IMAGE,
  { title: 'Hauptseite', wikitext: 'Willkommen' },
];

const json = (body: unknown) => ({
  ok: true,
  status: 200,
  json: async () => body,
  arrayBuffer: async () => new ArrayBuffer(0),
  headers: { get: () => null },
});

// The Koch-Wiki API as the client sees it, answering from the fixtures; any other URL is a file
// download.
const fakeFetch: jest.MockedFunction<Fetch> = jest.fn(async (url: string) => {
  if (!url.startsWith(SOURCES.kochwiki.api)) {
    return {
      ...json(null),
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
    };
  }
  const params = new URL(url).searchParams;
  if (params.get('list') === 'categorymembers') {
    return json({ query: { categorymembers: PAGES.map(page => ({ title: page.title })) } });
  }
  if (params.get('prop') === 'revisions') {
    const titles = params.get('titles')!.split('|');
    return json({
      query: {
        pages: PAGES.filter(page => titles.includes(page.title)).map(page => ({
          title: page.title,
          revisions: [{ revid: 1, slots: { main: { content: page.wikitext } } }],
        })),
      },
    });
  }
  const files = params.get('titles')!.split('|');
  return json({
    query: {
      pages: files.map(title => {
        const info = FILE_INFO[title.replace('File:', '') as keyof typeof FILE_INFO];
        return {
          title,
          imageinfo: info
            ? [
                {
                  url: `https://upload.example/${title}`,
                  descriptionurl: `https://www.kochwiki.org/wiki/${title}`,
                  extmetadata: {
                    Artist: { value: info.artist },
                    LicenseShortName: { value: info.license },
                  },
                },
              ]
            : undefined,
        };
      }),
    },
  });
});

const wiki = (sourceId: SourceId) => createMediaWikiClient(SOURCES[sourceId], fakeFetch);

const CATALOG: CatalogProduct[] = [
  {
    id: 'potato',
    department: 'vegetables',
    default_unit: 'g',
    names: {
      uk: { name: 'картопля', aliases: [] },
      en: { name: 'potato', aliases: [] },
      de: { name: 'Kartoffel', aliases: [] },
      pt: { name: 'batata', aliases: [] },
    },
  },
];

const mockModel = createProvider('mock')!;
const parallelize: Parallelizer = (recipe, options) =>
  runParallelize({ kind: 'recipe', recipe, ...options }, mockModel, {
    recipeId: recipe.id,
    authorId: recipe.authorId,
  });

describe('recipe-base pipeline', () => {
  beforeEach(() => jest.clearAllMocks());

  it('collect: the limit counts recipes, not pages', async () => {
    const store = memoryWorkStore();
    expect(await collect('kochwiki', 'Kategorie:X', 1, wiki('kochwiki'), store, log)).toEqual({
      added: 1,
      skipped: {},
    });
    expect(await collect('kochwiki', 'Kategorie:X', 5, wiki('kochwiki'), store, log)).toEqual({
      added: 1,
      skipped: { not_a_recipe: 1 },
    });
  });

  it('takes a page from the wiki to rows for the live base, each stage once', async () => {
    const store = memoryWorkStore();

    // 1. Collect: recipe pages only; a second run adds nothing.
    const collected = await collect(
      'kochwiki',
      'Kategorie:Kartoffelgerichte',
      10,
      wiki('kochwiki'),
      store,
      log,
    );
    expect(collected).toEqual({ added: 2, skipped: { not_a_recipe: 1 } });
    expect(
      (await collect('kochwiki', 'Kategorie:Kartoffelgerichte', 10, wiki('kochwiki'), store, log))
        .added,
    ).toBe(0);
    const id = recipeIdFor({ sourceId: 'kochwiki', pageTitle: KOCHWIKI_PAGE.title });
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(log.info).not.toHaveBeenCalledWith(expect.stringContaining('Benutzer:'));

    // 2. Normalize: amounts, units, the catalogue link, unknown names queued.
    await runNormalize(store, buildProductIndex(CATALOG), log);
    const normalized = store.records.get(id)!.normalized!;
    expect(normalized.ingredients[0]).toMatchObject({
      productId: 'potato',
      amount: 800,
      unit: 'g',
    });
    expect(normalized.servings).toBe(4);
    expect(normalized.source).toEqual({
      type: 'api',
      provider: 'kochwiki',
      url: 'https://www.kochwiki.org/wiki/Bratkartoffeln_mit_Dip',
      license: 'CC BY-SA 3.0',
      attribution: 'Koch-Wiki',
      modified: true,
    });
    expect((await store.queue()).map(entry => entry.name)).toEqual(
      expect.arrayContaining(['Quark', 'Butterschmalz', 'Zwiebeln']),
    );

    // 3. Decompose with the server module; photos stay on their steps.
    await runDecompose(store, parallelize, 'mock', log);
    const decomposed = store.records.get(id)!.decomposed!;
    expect(validateRecipe(decomposed.recipe)).toEqual([]);
    expect(decomposed.recipe.steps.map(step => step.photo?.file)).toEqual([
      undefined,
      'Bratkartoffeln01.jpg',
      'Bratkartoffeln02.jpg',
    ]);

    // 4. Review: doubted recipes go to a person; the sheet shows source next to result.
    const selection = await runSelectForReview(store, { count: 0 }, 1);
    expect(selection.pending).toContain(id);
    expect(reviewSheet([store.records.get(id)!])).toContain(
      'source: 800 g festkochende Kartoffeln',
    );
    await runTranslate(store, mockTranslator, log);
    expect(store.records.get(id)!.translations).toBeUndefined();
    expect(await decideReview(store, id, 'approved')).toBe(true);
    const other = recipeIdFor({ sourceId: 'kochwiki', pageTitle: KOCHWIKI_NO_IMAGE.title });
    await decideReview(store, other, 'approved');

    // 5. Translate into the other release languages, checked.
    await runTranslate(store, mockTranslator, log);
    const translations = store.records.get(id)!.translations!;
    expect(Object.keys(translations).sort()).toEqual(['en', 'pt', 'uk']);
    expect(translations.uk!.problems).toEqual([]);

    // 6. Media: copied with author and licence; a file we may not use is dropped.
    const uploads: string[] = [];
    await runMedia(store, wiki, fakeFetch, { upload: async path => void uploads.push(path) }, log);
    expect(uploads).toEqual([`base/${id}/cover.jpg`, `base/${id}/s2.jpg`]);
    const media = store.records.get(id)!.media!;
    expect(media.cover).toEqual({
      file: `base/${id}/cover.jpg`,
      author: 'Anna Beispiel',
      license: 'CC BY-SA 3.0',
      sourceUrl: 'https://www.kochwiki.org/wiki/File:Bratkartoffeln03.jpg',
    });
    expect(media.dropped).toEqual(['Bratkartoffeln02.jpg']);
    expect(store.records.get(id)!.doubts).toContainEqual(
      expect.objectContaining({ stage: 'media', kind: 'licenseNotUsable', targetId: 's3' }),
    );

    // 7. Load: stand-in translations never reach the base; a recipe without a cover is held.
    const saved: Parameters<BaseStore['saveRecipe']>[] = [];
    const base: BaseStore = {
      saveProducts: jest.fn(),
      saveRecipe: async (...args) => void saved.push(args),
    };
    const result = await runLoad(store, base, { refusedProviders: ['mock'] }, log);
    expect(result.loaded).toBe(1);
    expect(result.held).toEqual({ [other]: ['coverMissing'] });
    const [[rows, loadedTranslations]] = saved as [Parameters<BaseStore['saveRecipe']>];
    expect(rows.recipe).toMatchObject({
      id,
      author_id: null,
      cover_photo: media.cover,
      moderation: 'approved',
    });
    expect(rows.steps.map(step => (step.photo as { file?: string } | null)?.file ?? null)).toEqual([
      null,
      `base/${id}/s2.jpg`,
      null,
    ]);
    expect(loadedTranslations).toEqual([]);

    expect(status([...store.records.values()]).byStage).toEqual({
      collected: 2,
      normalized: 2,
      decomposed: 2,
      passedReview: 2,
      translated: 2,
      media: 2,
      loaded: 1,
    });
  });

  it('a decomposition that fails is recorded and retried on the next run', async () => {
    const store = memoryWorkStore();
    await collect('kochwiki', 'Kategorie:X', 10, wiki('kochwiki'), store, log);
    await runNormalize(store, buildProductIndex([]), log);

    await runDecompose(store, async () => Promise.reject(new Error('timeout')), 'mock', log);
    const [record] = [...store.records.values()];
    expect(record!.errors).toEqual([
      expect.objectContaining({ stage: 'decompose', message: 'timeout' }),
    ]);
    expect(record!.decomposed).toBeUndefined();

    expect(await runDecompose(store, parallelize, 'mock', log)).toBe(2);
    expect([...store.records.values()].every(item => item.errors.length === 0)).toBe(true);
  });
});

describe('recipe-base pipeline: covers, title lists, normalizing again', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reads the licence and author of a Koch-Wiki file page from its categories and template', () => {
    expect(
      filePageTerms('{{Information\n|Beschreibung=Topf\n|Urheber=[[Benutzer:Anna|Anna B.]]\n}}', [
        'Kategorie:Bilder, cc-by-sa',
      ]),
    ).toEqual({ license: 'CC BY-SA 3.0', author: 'Anna B.' });
    expect(filePageTerms('{{GPL}}', ['Kategorie:Bilder, GPL'])).toEqual({});
  });

  it('collects the pages of a title list once, leaving user pages out', async () => {
    const store = memoryWorkStore();
    const titles = ['Benutzer:Koch/Entwurf', 'Bratkartoffeln mit Dip'];
    expect(await collectPages('kochwiki', titles, 10, wiki('kochwiki'), store, log)).toEqual({
      added: 1,
      skipped: {},
    });
    expect(await collectPages('kochwiki', titles, 10, wiki('kochwiki'), store, log)).toEqual({
      added: 0,
      skipped: {},
    });
  });

  it('marks each recipe whose cover may be copied and changed, once', async () => {
    const store = memoryWorkStore();
    await collect('kochwiki', 'Kategorie:X', 10, wiki('kochwiki'), store, log);

    expect(await runCoverCheck(store, wiki, log)).toBe(1);
    const byTitle = new Map([...store.records.values()].map(r => [r.raw.pageTitle, r.coverCheck]));
    expect(byTitle.get('Bratkartoffeln mit Dip')).toEqual(
      expect.objectContaining({ usable: true, license: 'CC BY-SA 3.0' }),
    );
    expect(byTitle.get('Gurkenwasser')).toEqual(expect.objectContaining({ usable: false }));

    fakeFetch.mockClear();
    expect(await runCoverCheck(store, wiki, log)).toBe(0);
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it('normalizing again links ingredients to products added to the catalogue since', async () => {
    const store = memoryWorkStore();
    await collect('kochwiki', 'Kategorie:X', 10, wiki('kochwiki'), store, log);
    await runNormalize(store, buildProductIndex([]), log);
    const linked = () =>
      [...store.records.values()].flatMap(r =>
        (r.normalized?.ingredients ?? []).flatMap(i => (i.productId ? [i.productId] : [])),
      );
    expect(linked()).toEqual([]);
    expect(await store.queue()).not.toEqual([]);

    await runNormalize(store, buildProductIndex(CATALOG), log);
    expect(linked()).toEqual([]);

    await runNormalize(store, buildProductIndex(CATALOG), log, { again: true });
    expect(linked()).toEqual(['potato']);
    expect((await store.queue()).map(item => item.name)).not.toContain('Kartoffel');
  });
});
