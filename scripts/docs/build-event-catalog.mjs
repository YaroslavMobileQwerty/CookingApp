#!/usr/bin/env node
// Builds the event catalogue in docs/07-analytics.md from the interaction tables in
// docs/06-interactions/*.md, and checks every property against the property dictionary.
//
//   node scripts/docs/build-event-catalog.mjs          rewrite the catalogue
//   node scripts/docs/build-event-catalog.mjs --check  exit 1 if it is stale or invalid
//   node scripts/docs/build-event-catalog.mjs --props  print every property in use

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const interactionsDir = join(root, 'docs', '06-interactions');
const analyticsPath = join(root, 'docs', '07-analytics.md');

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
const problems = [];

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
      const entry = events.get(name) ?? { props: new Set(), places: new Map() };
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
  events.set('screen_viewed', { props: new Set(['screen', 'source']), places: new Map([['Спільне', 'README.md']]) });
}

const analytics = readFileSync(analyticsPath, 'utf8');
// The dictionary is every table row above the generated catalogue whose first cell is `a_name`.
const dictionary = new Set(
  [...analytics.slice(0, Math.max(0, analytics.indexOf(START))).matchAll(/^\| `([a-z0-9_]+)` \|/gm)].map(m => m[1]),
);
const usedProps = new Set([...events.values()].flatMap(e => [...e.props]));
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

for (const problem of problems) console.error(`✗ ${problem}`);

if (process.argv.includes('--check')) {
  if (next !== analytics) console.error('✗ catalogue in 07-analytics.md is stale — run the script without --check');
  process.exit(problems.length > 0 || next !== analytics ? 1 : 0);
}

writeFileSync(analyticsPath, next);
console.log(`${events.size} events, ${usedProps.size} properties, ${problems.length} problems`);
process.exit(problems.length > 0 ? 1 : 0);
