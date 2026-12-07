import type { RecipeLocale } from '~/domain/recipe/types';

import type { SourceId } from './types';

// The sources the base is collected from, with the terms read before collecting
// (docs/05-open-questions.md, 11, checked 05.12.2026). The licence here applies to the page text;
// every file carries its own author and licence, read from its file page.

export interface Source {
  id: SourceId;
  name: string;
  locale: RecipeLocale;
  api: string;
  // Page URL for a title: `${pageBase}${encoded title}`.
  pageBase: string;
  license: string;
  licenseUrl: string;
  termsCheckedOn: string;
  // How the wiki names its file namespace in wikitext; all are accepted when reading.
  filePrefixes: string[];
}

export const SOURCES: Record<SourceId, Source> = {
  kochwiki: {
    id: 'kochwiki',
    name: 'Koch-Wiki',
    locale: 'de',
    api: 'https://www.kochwiki.org/w/api.php',
    pageBase: 'https://www.kochwiki.org/wiki/',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    termsCheckedOn: '2026-12-05',
    filePrefixes: ['Datei', 'Bild', 'File', 'Image'],
  },
  wikibooks: {
    id: 'wikibooks',
    name: 'Wikibooks Cookbook',
    locale: 'en',
    api: 'https://en.wikibooks.org/w/api.php',
    pageBase: 'https://en.wikibooks.org/wiki/',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    termsCheckedOn: '2026-12-05',
    filePrefixes: ['File', 'Image'],
  },
  wikilivros: {
    id: 'wikilivros',
    name: 'Wikilivros, Livro de receitas',
    locale: 'pt',
    api: 'https://pt.wikibooks.org/w/api.php',
    pageBase: 'https://pt.wikibooks.org/wiki/',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    termsCheckedOn: '2026-12-05',
    filePrefixes: ['Ficheiro', 'Arquivo', 'Imagem', 'File', 'Image'],
  },
};

export const pageUrl = (source: Source, title: string): string =>
  `${source.pageBase}${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/')}`;
