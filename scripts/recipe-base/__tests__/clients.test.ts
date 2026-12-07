import { createMediaWikiClient, type Fetch, USER_AGENT, userAgent } from '../mediawiki';
import { usableLicense } from '../media';
import { stepTitle } from '../normalize';
import { SOURCES } from '../sources';
import { checkTranslation, mockTranslator } from '../translate';
import type { Recipe } from '~/domain/recipe/types';

const answer = (body: unknown) => ({
  ok: true,
  status: 200,
  json: async () => body,
  arrayBuffer: async () => new ArrayBuffer(0),
  headers: { get: () => null },
});

describe('MediaWiki client', () => {
  it('follows category continuation up to the limit, with a generic user agent', async () => {
    const fetch: jest.MockedFunction<Fetch> = jest.fn(async (url: string) =>
      new URL(url).searchParams.get('cmcontinue')
        ? answer({ query: { categorymembers: [{ title: 'C' }, { title: 'D' }] } })
        : answer({
            query: { categorymembers: [{ title: 'A' }, { title: 'B' }] },
            continue: { cmcontinue: 'page|x|1' },
          }),
    );
    const client = createMediaWikiClient(SOURCES.wikibooks, fetch);

    expect(await client.categoryPages('Category:Carrot recipes', 3)).toEqual(['A', 'B', 'C']);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0]![1]).toEqual({ headers: { 'User-Agent': USER_AGENT } });
    expect(USER_AGENT).not.toMatch(/@|cook/i);
  });

  it('puts the contact from the environment into the User-Agent', async () => {
    const fetch: jest.MockedFunction<Fetch> = jest.fn(async (_url: string) =>
      answer({ query: { categorymembers: [{ title: 'A' }] } }),
    );
    const client = createMediaWikiClient(SOURCES.wikibooks, fetch, undefined, 'owner@example.org');

    await client.categoryPages('Category:Carrot recipes', 1);

    expect(fetch.mock.calls[0]![1]).toEqual({
      headers: {
        'User-Agent':
          'recipe-base-pipeline/0.1 (owner@example.org; MediaWiki API client; batch, low rate)',
      },
    });
    expect(userAgent('  ')).toBe(USER_AGENT);
  });

  it('reads file author and licence without markup', async () => {
    const fetch: Fetch = async () =>
      answer({
        query: {
          pages: [
            {
              title: 'File:Banana on pancake.jpg',
              imageinfo: [
                {
                  url: 'https://upload.example/b.jpg',
                  descriptionurl: 'https://commons.example/File:B.jpg',
                  extmetadata: {
                    Artist: { value: '<a href="//flickr">Some&nbsp;Author</a>' },
                    LicenseShortName: { value: 'CC BY-SA 2.0' },
                  },
                },
              ],
            },
            { title: 'File:Gone.jpg', missing: true },
          ],
        },
      });
    const [file, ...rest] = await createMediaWikiClient(SOURCES.wikibooks, fetch).files([
      'Banana on pancake.jpg',
      'Gone.jpg',
    ]);
    expect(file).toEqual({
      name: 'Banana on pancake.jpg',
      url: 'https://upload.example/b.jpg',
      author: 'Some Author',
      license: 'CC BY-SA 2.0',
      descriptionUrl: 'https://commons.example/File:B.jpg',
    });
    expect(rest).toEqual([]);
  });

  it('takes the 1600 px copy of an image when it keeps the file type', async () => {
    const urls: string[] = [];
    const fetch: Fetch = async url => {
      urls.push(url);
      return answer({
        query: {
          pages: [
            {
              title: 'File:Big.JPG',
              imageinfo: [
                {
                  url: 'https://upload.example/Big.JPG',
                  thumburl: 'https://upload.example/1600px-Big.JPG',
                },
              ],
            },
            {
              title: 'File:Plan.svg',
              imageinfo: [
                {
                  url: 'https://upload.example/Plan.svg',
                  thumburl: 'https://upload.example/1600px-Plan.svg.png',
                },
              ],
            },
          ],
        },
      });
    };
    const files = await createMediaWikiClient(SOURCES.wikibooks, fetch).files([
      'Big.JPG',
      'Plan.svg',
    ]);
    expect(urls[0]).toContain('iiurlwidth=1600');
    expect(files.map(file => file.url)).toEqual([
      'https://upload.example/1600px-Big.JPG',
      'https://upload.example/Plan.svg',
    ]);
  });

  it('a request that fails stops the stage', async () => {
    const fetch: Fetch = async () => ({ ...answer(null), ok: false, status: 503 });
    await expect(createMediaWikiClient(SOURCES.kochwiki, fetch).pages(['A'])).rejects.toThrow(
      'kochwiki: HTTP 503',
    );
  });
});

describe('checks', () => {
  it.each([
    ['CC BY-SA 3.0', true],
    ['CC-BY-4.0', true],
    ['CC0', true],
    ['Public domain', true],
    ['CC BY-NC 4.0', false],
    ['All rights reserved', false],
    [undefined, false],
  ])('licence %s usable: %s', (license, usable) => {
    expect(usableLicense(license)).toBe(usable);
  });

  it('a step title is the first clause, cut at a word', () => {
    expect(stepTitle('Die Kartoffeln kochen, abgießen und abkühlen lassen.')).toBe(
      'Die Kartoffeln kochen',
    );
    expect(stepTitle('Butterschmalz in der großen gusseisernen Pfanne sehr stark erhitzen')).toBe(
      'Butterschmalz in der großen gusseisernen Pfanne…',
    );
  });

  it('a translation that lost a step or changed a number is refused', async () => {
    const recipe: Recipe = {
      id: 'r1',
      authorId: 'base',
      title: 'Glazed carrots',
      description: '',
      servings: 2,
      tags: [],
      visibility: 'public',
      locale: 'en',
      source: { type: 'api', attribution: 'Wikibooks Cookbook' },
      ingredients: [{ id: 'i1', name: 'carrots', amount: 300, unit: 'g', optional: false }],
      tracks: [{ id: 't1', kind: 'pot', label: 'Pot' }],
      steps: [
        {
          id: 's1',
          trackId: 't1',
          title: 'Boil',
          text: 'Boil for 8 minutes.',
          process: 'boil',
          attention: 'passive',
          durationSec: 480,
          timerLabel: 'carrots',
          dependsOn: [],
          ingredientIds: ['i1'],
        },
      ],
    };
    const good = await mockTranslator.translate(recipe, 'de');
    expect(checkTranslation(recipe, good)).toEqual([]);

    const bad = {
      ...good,
      steps: { s1: { title: 'Kochen', text: 'Zehn Minuten kochen.', timerLabel: 'Karotten' } },
      tracks: {},
    };
    expect(checkTranslation(recipe, bad)).toEqual(['track t1', 'step s1 numbers']);
  });
});
