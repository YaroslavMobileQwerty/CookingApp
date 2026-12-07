// Just enough MediaWiki markup to read recipe pages: sections, list items, top-level templates,
// galleries and inline cleanup. Not a general wikitext parser.

export interface Section {
  level: number;
  title: string;
  body: string;
}

export interface ListItem {
  depth: number;
  marker: '*' | '#' | ':';
  text: string;
}

const HEADING = /^(={1,6})\s*(.+?)\s*\1\s*$/;

// Splits a page into sections by heading. Text before the first heading is a level-0 section.
export const sections = (wikitext: string): Section[] => {
  const result: Section[] = [{ level: 0, title: '', body: '' }];
  for (const line of wikitext.split('\n')) {
    const heading = HEADING.exec(line);
    if (heading) {
      result.push({ level: heading[1]!.length, title: cleanInline(heading[2]!), body: '' });
    } else {
      const current = result[result.length - 1]!;
      current.body += `${line}\n`;
    }
  }
  return result;
};

// Splits `text` on `separator` where it is not inside `{{…}}` or `[[…]]`.
export const splitTopLevel = (text: string, separator: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (let index = 0; index < text.length; index += 1) {
    const pair = text.slice(index, index + 2);
    if (pair === '{{' || pair === '[[') {
      depth += 1;
      current += pair;
      index += 1;
    } else if ((pair === '}}' || pair === ']]') && depth > 0) {
      depth -= 1;
      current += pair;
      index += 1;
    } else if (text[index] === separator && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += text[index];
    }
  }
  parts.push(current);
  return parts;
};

// The body of the first top-level `{{name …}}`, matched case-insensitively and ignoring spaces
// and underscores in the name.
const findTemplate = (wikitext: string, names: string[]): string | null => {
  const wanted = new Set(names.map(name => name.toLowerCase().replace(/[\s_]/g, '')));
  let start = wikitext.indexOf('{{');
  while (start !== -1) {
    let depth = 0;
    let end = start;
    for (; end < wikitext.length; end += 1) {
      const pair = wikitext.slice(end, end + 2);
      if (pair === '{{') {
        depth += 1;
        end += 1;
      } else if (pair === '}}') {
        depth -= 1;
        end += 1;
        if (depth === 0) break;
      }
    }
    const body = wikitext.slice(start + 2, end - 1);
    const name = (splitTopLevel(body, '|')[0] ?? '').toLowerCase().replace(/[\s_]/g, '');
    if (wanted.has(name)) return body;
    start = wikitext.indexOf('{{', end + 1);
  }
  return null;
};

// Named parameters of a template, keys lower-cased; null when the page has no such template.
export const templateParams = (
  wikitext: string,
  names: string[],
): Record<string, string> | null => {
  const body = findTemplate(wikitext, names);
  if (body === null) return null;
  const params: Record<string, string> = {};
  for (const part of splitTopLevel(body, '|').slice(1)) {
    const equals = part.indexOf('=');
    if (equals === -1) continue;
    const key = part.slice(0, equals).trim().toLowerCase();
    const value = part.slice(equals + 1).trim();
    if (key && value) params[key] = value;
  }
  return params;
};

export const listItems = (body: string): ListItem[] =>
  body
    .split('\n')
    .map(line => /^([*#:]+)\s*(.*)$/.exec(line))
    .filter((match): match is RegExpExecArray => match !== null)
    .map(match => ({
      depth: match[1]!.length,
      marker: match[1]!.slice(-1) as ListItem['marker'],
      text: match[2]!,
    }));

const prefixPattern = (prefixes: string[]): string => prefixes.join('|');

// `X.jpg` from `[[File:X.jpg|300px|…]]`, `File:X.jpg` or a bare `X.jpg`.
export const fileName = (value: string, prefixes: string[]): string | undefined => {
  const pattern = new RegExp(
    `^\\[*\\s*(?:(?:${prefixPattern(prefixes)})\\s*:)?\\s*([^|\\]]+)`,
    'i',
  );
  const match = pattern.exec(value.trim());
  const name = match?.[1]?.trim().replace(/_/g, ' ');
  if (!name || !/\.(jpe?g|png|gif|webp|svg|tiff?)$/i.test(name)) return undefined;
  return name;
};

// Files embedded inline with `[[File:…]]`, in order.
export const inlineFiles = (text: string, prefixes: string[]): string[] => {
  const pattern = new RegExp(`\\[\\[\\s*(?:${prefixPattern(prefixes)})\\s*:([^|\\]]+)`, 'gi');
  return [...text.matchAll(pattern)].map(match => match[1]!.trim().replace(/_/g, ' '));
};

export interface GalleryItem {
  file: string;
  caption: string;
}

export const galleries = (text: string, prefixes: string[]): GalleryItem[] =>
  [...text.matchAll(/<gallery[^>]*>([\s\S]*?)<\/gallery>/gi)].flatMap(match =>
    match[1]!
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .flatMap(line => {
        const [file, ...caption] = line.split('|');
        const name = fileName(file ?? '', prefixes);
        return name ? [{ file: name, caption: cleanInline(caption.join('|')) }] : [];
      }),
  );

export const categories = (wikitext: string): string[] =>
  [...wikitext.matchAll(/\[\[\s*(?:Kategorie|Category|Categoria)\s*:([^|\]]+)/gi)].map(match =>
    match[1]!.trim(),
  );

// Units of Wikipedia-style `{{convert}}` and `{{#invoke:temperature}}` as the recipe writes them;
// the converted value the template would add is left out, as the pipeline keeps the source unit.
const CONVERT_UNITS: Record<string, string> = { f: '°F', c: '°C', usoz: 'fl oz', l: 'l' };
const RANGE_WORDS = new Set(['-', '–', 'to', 'and', 'or', 'x', 'by']);

const convertTemplate = (args: string[]): string => {
  const positional = args.filter(arg => !arg.includes('='));
  const [first = '', second, third] = positional;
  const range = second !== undefined && RANGE_WORDS.has(second.toLowerCase()) && third;
  const value = range
    ? `${first}${second === '-' || second === '–' ? '–' : ` ${second} `}${third}`
    : first;
  const unit = positional[range ? 3 : 1] ?? '';
  return `${value} ${CONVERT_UNITS[unit.toLowerCase()] ?? unit}`.trim();
};

// Templates that carry text worth keeping; any other template is dropped.
const inlineTemplate = (body: string): string => {
  const [name = '', ...args] = splitTopLevel(body, '|').map(part => part.trim());
  switch (name.toLowerCase()) {
    case 'b':
    case 'bruch':
    case 'frac':
      return args.length >= 2 ? `${args[0]}/${args[1]}` : (args[0] ?? '');
    case 'grad':
    case 'g': // Koch-Wiki redirect to {{Grad}}
      return `${args[0] ?? ''} °C`;
    case 'convert':
    case 'cvt':
      return convertTemplate(args);
    case '#invoke:temperature': {
      const [scale = '', value = ''] = args;
      return `${value} ${CONVERT_UNITS[scale.toLowerCase()] ?? scale}`.trim();
    }
    default:
      return '';
  }
};

const replaceTemplates = (text: string): string => {
  let result = text;
  // Innermost first, so nested templates resolve.
  for (let guard = 0; guard < 20 && result.includes('{{'); guard += 1) {
    const next = result.replace(/\{\{([^{}]*)\}\}/g, (_, body: string) => inlineTemplate(body));
    if (next === result) break;
    result = next;
  }
  return result;
};

// Plain text of a line of wikitext.
// HTML entities the wikis write in text («&frac12; cup», «z.&#8239;B.»).
const ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  ndash: '–',
  mdash: '—',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
  deg: '°',
  times: '×',
  hellip: '…',
};

export const decodeEntities = (text: string): string =>
  text
    .replace(/&#(\d+);/g, (_, code: string) => {
      const char = String.fromCodePoint(Number(code));
      return /\s/u.test(char) || Number(code) === 8239 ? ' ' : char;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z0-9]+);/gi, (whole, name: string) => ENTITIES[name.toLowerCase()] ?? whole);

export const cleanInline = (text: string): string =>
  replaceTemplates(
    text
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<ref[^>]*\/>/gi, '')
      .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, ''),
  )
    // Files inside text are read separately.
    .replace(/\[\[\s*(?:Datei|Bild|File|Image|Ficheiro|Arquivo|Imagem)\s*:[^\]]*\]\]/gi, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, (_, label: string) => label)
    .replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1')
    .replace(/\[https?:\/\/[^\]\s]+\]/g, '')
    .replace(/'{2,}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z0-9#]+;/gi, entity => decodeEntities(entity))
    .replace(/\s+/g, ' ')
    .trim();
