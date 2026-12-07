#!/usr/bin/env node
// Builds the event catalogue in docs/07-analytics.md from the interaction tables in
// docs/06-interactions/*.md, and checks every property against the property dictionary.
// From the same tables it generates the typed event map and the route → screen code map that
// the analytics service uses.
//
//   node scripts/docs/build-event-catalog.mjs          rewrite the catalogue and the generated code
//   node scripts/docs/build-event-catalog.mjs --check  exit 1 if any of them is stale or invalid
//   node scripts/docs/build-event-catalog.mjs --props  print every property in use

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import prettier from 'prettier';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const interactionsDir = join(root, 'docs', '06-interactions');
const analyticsPath = join(root, 'docs', '07-analytics.md');
const analyticsServiceDir = join(root, 'src', 'shared', 'services', 'analytics');
const eventsPath = join(analyticsServiceDir, 'events.ts');
const screensPath = join(analyticsServiceDir, 'screens.ts');

const START = '<!-- events:start -->';
const END = '<!-- events:end -->';
const EVENT_RE = /`([a-z][a-z0-9_]*)`(?:\s*\{([^}]*)\})?/g;
const NAME_RE = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;
// Sent with every event by the analytics service, so never listed in a table.
const GLOBAL_PROPS = new Set([
  'screen', 'user_id', 'anon_id', 'is_guest', 'cooking_session_id', 'is_online',
  'app_version', 'platform', 'locale',
]);

const splitRow = line => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());

const events = new Map();
const routes = new Map();
const problems = [];

// `/(tabs)/` and `/(tabs)` are the same route.
// Route groups such as `(tabs)` do not change the URL, so `/(tabs)/search` is `/search`. The
// navigation listener drops them from the runtime segments the same way.
const normalizeRoute = route => {
  const segments = route.split('/').filter(segment => segment && !/^\(.+\)$/.test(segment));
  return `/${segments.join('/')}`;
};

for (const file of readdirSync(interactionsDir).filter(f => f.endsWith('.md')).sort()) {
  let place = file === 'README.md' ? 'Спільне' : file.replace('.md', '');
  let headers = null;

  for (const line of readFileSync(join(interactionsDir, file), 'utf8').split('\n')) {
    const heading = line.match(/^## (.+)$/);
    if (heading && file !== 'README.md') {
      const code = heading[1].match(/^([A-J]\d+(?:–[A-J]?\d+)?)\s·/);
      place = code ? code[1] : heading[1].trim();
      headers = null;
      continue;
    }
    const route = line.match(/^Маршрут: `([^`]+)`/);
    if (route && /^[A-J]\d+$/.test(place)) {
      const path = normalizeRoute(route[1]);
      if (routes.has(path)) problems.push(`${file}: route "${path}" is claimed by two screens`);
      routes.set(path, place);
    }
    if (!line.trim().startsWith('|')) {
      headers = null;
      continue;
    }
    const cells = splitRow(line);
    if (!headers) {
      headers = cells;
      continue;
    }
    if (cells.every(c => /^:?-+:?$/.test(c))) continue;
    const eventColumn = headers.indexOf('Івент');
    if (eventColumn === -1) continue;

    for (const match of (cells[eventColumn] ?? '').matchAll(EVENT_RE)) {
      const [, name, rawProps] = match;
      if (!NAME_RE.test(name)) problems.push(`${file}: "${name}" is not snake_case object_action`);
      const props = (rawProps ?? '').split(',').map(p => p.trim()).filter(Boolean);
      const entry = events.get(name) ?? { props: new Set(), places: new Map(), rows: [] };
      // A row that names properties: a property some of these rows leave out is optional.
      if (rawProps !== undefined) entry.rows.push(props);
      for (const prop of props) {
        if (GLOBAL_PROPS.has(prop) && name !== 'screen_viewed' && prop !== 'screen') {
          problems.push(`${file}: "${name}" lists global property "${prop}"`);
        }
        entry.props.add(prop);
      }
      entry.places.set(place, file);
      events.set(name, entry);
    }
  }
}

// screen_viewed is described in prose in the README, not in a table row.
if (!events.has('screen_viewed')) {
  events.set('screen_viewed', {
    props: new Set(['screen', 'source']),
    places: new Map([['Спільне', 'README.md']]),
    rows: [['screen', 'source']],
  });
}

const analytics = readFileSync(analyticsPath, 'utf8');
const prose = analytics.slice(0, Math.max(0, analytics.indexOf(START)));
// The dictionary is every table row above the generated catalogue whose first cell is `a_name`:
// | `name` | type | meaning |
const dictionaryTypes = new Map(
  [...prose.matchAll(/^\| `([a-z0-9_]+)` \|([^|]*)\|([^|]*)\|/gm)].map(([, name, type, meaning]) => [
    name,
    { type: type.trim(), meaning: meaning.trim() },
  ]),
);
const dictionary = new Set(dictionaryTypes.keys());
const usedProps = new Set([...events.values()].flatMap(e => [...e.props]));

// Properties whose values depend on the event: | `event`, `event` | `prop` | `value`, `value` |
const backticked = text => [...text.matchAll(/`([^`]+)`/g)].map(m => m[1]);
const overloads = new Map();
const overloadSection = prose.split('## Значення перевантажених властивостей')[1]?.split(/\n## /)[0] ?? '';
for (const line of overloadSection.split('\n').filter(l => l.startsWith('| `'))) {
  const [eventsCell, propCell, valuesCell] = splitRow(line);
  const [prop] = backticked(propCell);
  for (const name of backticked(eventsCell)) overloads.set(`${name}.${prop}`, backticked(valuesCell));
}
for (const prop of [...usedProps].sort()) {
  if (!dictionary.has(prop)) problems.push(`property "${prop}" is missing from the dictionary in 07-analytics.md`);
}

if (process.argv.includes('--props')) {
  console.log([...usedProps].sort().join('\n'));
  process.exit(0);
}

const sorted = [...events.entries()].sort(([a], [b]) => a.localeCompare(b));
const groups = new Map();
for (const [name, entry] of sorted) {
  const group = name.split('_')[0];
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push([name, entry]);
}

const out = [`Усього івентів: **${events.size}**. Згенеровано з \`docs/06-interactions/\` — руками не редагувати.`, ''];
for (const [group, rows] of groups) {
  out.push(`### ${group}`, '', '| Івент | Властивості | Де виникає |', '|---|---|---|');
  for (const [name, entry] of rows) {
    const props = [...entry.props].map(p => `\`${p}\``).join(', ') || '—';
    const places = [...entry.places].map(([label, file]) => `[${label}](06-interactions/${file})`).join(', ');
    out.push(`| \`${name}\` | ${props} | ${places} |`);
  }
  out.push('');
}

const startIndex = analytics.indexOf(START);
const endIndex = analytics.indexOf(END);
if (startIndex === -1 || endIndex === -1) {
  console.error(`07-analytics.md must contain ${START} and ${END}`);
  process.exit(1);
}
const next = `${analytics.slice(0, startIndex + START.length)}\n${out.join('\n')}${analytics.slice(endIndex)}`;

// ---------- generated code ----------

const literalUnion = values => values.map(v => `'${v}'`).join(' | ');

// The TypeScript type of one property of one event, from the dictionary's type column.
const propType = (eventName, prop) => {
  const overload = overloads.get(`${eventName}.${prop}`);
  if (overload?.length) return literalUnion(overload);
  const { type, meaning } = dictionaryTypes.get(prop) ?? {};
  switch (type) {
    case 'int':
      return 'number';
    case 'bool':
      return 'boolean';
    case 'string[]':
      return 'readonly string[]';
    case 'enum': {
      // A closed list in the meaning column becomes a union; an open one («…») stays a string.
      const values = backticked(meaning);
      return values.length && !meaning.includes('…') ? literalUnion(values) : 'string';
    }
    case 'string':
      return 'string';
    default:
      if (type !== undefined) problems.push(`property "${prop}" has unknown type "${type}"`);
      return 'string';
  }
};

const GENERATED = '// Generated by scripts/docs/build-event-catalog.mjs from docs/06-interactions — do not edit.';

const eventsSource = [
  GENERATED,
  '// One key per event in the catalogue of docs/07-analytics.md, with its properties.',
  '',
  'export type AnalyticsEvents = {',
  ...sorted.map(([name, entry]) => {
    const props = [...entry.props].map(prop => {
      const isOptional = entry.rows.some(row => !row.includes(prop));
      return `${prop}${isOptional ? '?' : ''}: ${propType(name, prop)};`;
    });
    return props.length ? `${name}: { ${props.join(' ')} };` : `${name}: Record<string, never>;`;
  }),
  '};',
  '',
  'export type AnalyticsEventName = keyof AnalyticsEvents;',
  '',
].join('\n');

const screensSource = [
  GENERATED,
  '// The screen code of each route, from the «Маршрут:» line of each screen.',
  '',
  'export const SCREEN_ROUTES: Readonly<Record<string, string>> = {',
  ...[...routes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, code]) => `'${path}': '${code}',`),
  '};',
  '',
].join('\n');

const format = async (source, filepath) =>
  prettier.format(source, { ...(await prettier.resolveConfig(filepath)), filepath });

const generated = [
  [eventsPath, await format(eventsSource, eventsPath)],
  [screensPath, await format(screensSource, screensPath)],
];
const isStale = ([path, source]) => !existsSync(path) || readFileSync(path, 'utf8') !== source;

for (const problem of problems) console.error(`✗ ${problem}`);

if (process.argv.includes('--check')) {
  if (next !== analytics) console.error('✗ catalogue in 07-analytics.md is stale — run the script without --check');
  const stale = generated.filter(isStale);
  for (const [path] of stale) console.error(`✗ ${path.slice(root.length + 1)} is stale — run the script without --check`);
  process.exit(problems.length > 0 || next !== analytics || stale.length > 0 ? 1 : 0);
}

writeFileSync(analyticsPath, next);
for (const [path, source] of generated) writeFileSync(path, source);
console.log(
  `${events.size} events, ${usedProps.size} properties, ${routes.size} routes, ${problems.length} problems`,
);
process.exit(problems.length > 0 ? 1 : 0);
