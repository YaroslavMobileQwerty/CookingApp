#!/usr/bin/env node
// Checks that every locale file has exactly the keys of the source (uk.json): nothing missing,
// nothing extra, no empty strings, and plural keys carry exactly the plural forms the language
// needs (Intl.PluralRules, the same rules i18next uses).
//
// Usage: node scripts/i18n/check-locales.mjs

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LOCALES_DIR = path.join(ROOT, 'src/shared/i18n/locales');
const SOURCE = 'uk';
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

const flatten = (node, prefix = '', out = new Map()) => {
  for (const [key, value] of Object.entries(node)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object') {
      flatten(value, fullKey, out);
    } else {
      out.set(fullKey, value);
    }
  }
  return out;
};

// base key -> { forms: plural forms present, plain: whether the key also exists without a suffix }
const describe = flat => {
  const bases = new Map();
  for (const key of flat.keys()) {
    const match = key.match(PLURAL_SUFFIX);
    const base = match ? key.slice(0, -match[0].length) : key;
    const entry = bases.get(base) ?? { forms: new Set(), plain: false };
    if (match) entry.forms.add(match[1]);
    else entry.plain = true;
    bases.set(base, entry);
  }
  return bases;
};

const languages = readdirSync(LOCALES_DIR)
  .filter(file => file.endsWith('.json'))
  .map(file => path.basename(file, '.json'));

if (!languages.includes(SOURCE)) {
  console.error(`i18n: source locale ${SOURCE}.json not found in ${LOCALES_DIR}`);
  process.exit(1);
}

const load = language =>
  flatten(JSON.parse(readFileSync(path.join(LOCALES_DIR, `${language}.json`), 'utf8')));

const source = describe(load(SOURCE));
const errors = [];

for (const language of languages) {
  const flat = load(language);
  const bases = describe(flat);
  const required = new Set(new Intl.PluralRules(language).resolvedOptions().pluralCategories);

  for (const [key, value] of flat) {
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push(`${language}: "${key}" is empty or not a string`);
    }
  }

  for (const [base, entry] of bases) {
    if (!source.has(base)) {
      errors.push(`${language}: "${base}" is not in ${SOURCE}.json`);
      continue;
    }
    const isPlural = source.get(base).forms.size > 0;
    if (isPlural) {
      if (entry.plain) {
        errors.push(`${language}: "${base}" is plural in ${SOURCE}.json; use ${base}_<form> keys`);
      }
      const missing = [...required].filter(form => !entry.forms.has(form));
      const extra = [...entry.forms].filter(form => !required.has(form));
      if (missing.length)
        errors.push(`${language}: "${base}" misses plural forms ${missing.join(', ')}`);
      if (extra.length)
        errors.push(
          `${language}: "${base}" has plural forms ${language} does not use: ${extra.join(', ')}`,
        );
    } else if (entry.forms.size > 0) {
      errors.push(`${language}: "${base}" has plural forms but is not plural in ${SOURCE}.json`);
    }
  }

  for (const base of source.keys()) {
    if (!bases.has(base)) errors.push(`${language}: missing "${base}"`);
  }
}

if (errors.length) {
  console.error(`i18n: ${errors.length} problem(s) in ${path.relative(ROOT, LOCALES_DIR)}`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`i18n: ${languages.length} locales, ${source.size} keys each — OK`);
