import type { WikiPage } from './parse';
import type { Source } from './sources';
import type { FileInfo } from './types';

// The MediaWiki API client for stage 1. `fetch` is passed in, so tests run on recorded answers and
// a real run can be throttled. Requests go one at a time with a pause between them, as the
// Wikimedia API etiquette asks.

export type Fetch = (
  url: string,
  init?: { headers?: Record<string, string> },
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
  arrayBuffer: () => Promise<ArrayBuffer>;
  headers: { get: (name: string) => string | null };
}>;

// A generic client name: no project details go to outside services. Wikimedia asks for a contact
// (an email address or a site) in the User-Agent; the owner sets it in `.env.local`
// (RECIPE_BASE_CONTACT), so it stays out of the repository.
export const USER_AGENT = 'recipe-base-pipeline/0.1 (MediaWiki API client; batch, low rate)';

export const userAgent = (contact?: string): string =>
  contact?.trim()
    ? `recipe-base-pipeline/0.1 (${contact.trim()}; MediaWiki API client; batch, low rate)`
    : USER_AGENT;

const query = (source: Source, params: Record<string, string>): string =>
  `${source.api}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;

export interface MediaWikiClient {
  categoryPages: (category: string, limit: number) => Promise<string[]>;
  pages: (titles: string[]) => Promise<WikiPage[]>;
  files: (names: string[]) => Promise<FileInfo[]>;
}

const stripHtml = (value: string | undefined): string | undefined => {
  const text = value
    ?.replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text || undefined;
};

// Koch-Wiki's licence templates put the file in a category (`{{cc-by-sa}}`: version 3.0, read
// from the template on 06.12.2026); the author is the `Author`/`Urheber` field of
// `{{Information}}`. Other licences there (GPL, «sonstige Lizenz», unknown source) give nothing,
// so the file is dropped.
const LICENSE_CATEGORIES: [RegExp, string][] = [
  [/:Bilder, cc-by-sa$/i, 'CC BY-SA 3.0'],
  [/:Bilder, GFDL$/i, 'GFDL'],
  [/:Bilder, gemeinfrei$/i, 'Public domain'],
];

export const filePageTerms = (
  wikitext: string,
  categories: string[],
): { license?: string; author?: string } => {
  const license = LICENSE_CATEGORIES.find(([pattern]) =>
    categories.some(category => pattern.test(category)),
  )?.[1];
  const field = /\|\s*(?:Author|Urheber)\s*=\s*((?:\[\[[^\]]*\]\]|[^|\n}])*)/i.exec(wikitext)?.[1];
  const author = field
    ?.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/'{2,}/g, '')
    .trim();
  return { ...(license ? { license } : {}), ...(author ? { author } : {}) };
};

export const COPY_WIDTH = 1600;

// A scaled copy keeps the original's file type (an SVG or TIFF scales to PNG/JPEG, so it does not).
const sameType = (copy: string | undefined, original: string): boolean => {
  const type = (url: string) =>
    /\.([a-z0-9]+)(?:\?.*)?$/i.exec(url)?.[1]?.toLowerCase().replace('jpeg', 'jpg');
  return copy !== undefined && type(copy) === type(original);
};

export const createMediaWikiClient = (
  source: Source,
  fetch: Fetch,
  wait: () => Promise<void> = async () => undefined,
  contact?: string,
): MediaWikiClient => {
  const headers = { 'User-Agent': userAgent(contact) };
  const get = async (params: Record<string, string>): Promise<Record<string, unknown>> => {
    await wait();
    const response = await fetch(query(source, params), { headers });
    if (!response.ok) throw new Error(`${source.id}: HTTP ${response.status}`);
    return (await response.json()) as Record<string, unknown>;
  };

  return {
    categoryPages: async (category, limit) => {
      const titles: string[] = [];
      let next: string | undefined;
      do {
        const answer = (await get({
          action: 'query',
          list: 'categorymembers',
          cmtitle: category,
          cmtype: 'page',
          cmlimit: String(Math.min(50, limit - titles.length)),
          ...(next ? { cmcontinue: next } : {}),
        })) as {
          query?: { categorymembers?: { title: string }[] };
          continue?: { cmcontinue?: string };
        };
        titles.push(...(answer.query?.categorymembers ?? []).map(member => member.title));
        next = answer.continue?.cmcontinue;
      } while (next && titles.length < limit);
      return titles.slice(0, limit);
    },

    pages: async titles => {
      const result: WikiPage[] = [];
      // The API takes up to 50 titles per request.
      for (let start = 0; start < titles.length; start += 50) {
        const answer = (await get({
          action: 'query',
          prop: 'revisions',
          rvprop: 'content|ids',
          rvslots: 'main',
          titles: titles.slice(start, start + 50).join('|'),
        })) as {
          query?: {
            pages?: {
              title: string;
              missing?: boolean;
              revisions?: { revid: number; slots: { main: { content: string } } }[];
            }[];
          };
        };
        for (const page of answer.query?.pages ?? []) {
          const revision = page.revisions?.[0];
          if (page.missing || !revision) continue;
          result.push({
            title: page.title,
            wikitext: revision.slots.main.content,
            revisionId: revision.revid,
          });
        }
      }
      return result;
    },

    files: async names => {
      const result: FileInfo[] = [];
      for (let start = 0; start < names.length; start += 50) {
        const answer = (await get({
          action: 'query',
          prop: 'imageinfo|categories|revisions',
          iiprop: 'url|extmetadata',
          // Camera originals can pass the bucket's size limit; a 1600 px copy is plenty for a cover.
          iiurlwidth: String(COPY_WIDTH),
          cllimit: 'max',
          rvprop: 'content',
          rvslots: 'main',
          titles: names
            .slice(start, start + 50)
            .map(name => `File:${name}`)
            .join('|'),
        })) as {
          query?: {
            pages?: {
              title: string;
              imageinfo?: {
                url: string;
                thumburl?: string;
                descriptionurl?: string;
                extmetadata?: Record<string, { value?: string }>;
              }[];
              categories?: { title: string }[];
              revisions?: { slots: { main: { content: string } } }[];
            }[];
          };
        };
        for (const page of answer.query?.pages ?? []) {
          const info = page.imageinfo?.[0];
          if (!info) continue;
          const meta = info.extmetadata ?? {};
          // Wikis without file metadata (Koch-Wiki) say it on the file page itself.
          const onPage = filePageTerms(
            page.revisions?.[0]?.slots.main.content ?? '',
            (page.categories ?? []).map(category => category.title),
          );
          const author = stripHtml(meta.Artist?.value) ?? onPage.author;
          const license = stripHtml(meta.LicenseShortName?.value) ?? onPage.license;
          const licenseUrl = stripHtml(meta.LicenseUrl?.value);
          result.push({
            name: page.title.replace(/^[^:]+:/, ''),
            url: sameType(info.thumburl, info.url) ? info.thumburl! : info.url,
            ...(author ? { author } : {}),
            ...(license ? { license } : {}),
            ...(licenseUrl ? { licenseUrl } : {}),
            ...(info.descriptionurl ? { descriptionUrl: info.descriptionurl } : {}),
          });
        }
      }
      return result;
    },
  };
};
