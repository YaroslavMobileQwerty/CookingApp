#!/usr/bin/env node
// Writes the import map (`deno.json`) of every edge function under supabase/functions.
//
// The app writes imports without file extensions (`./types`, `~/domain/recipe/schema`); the
// Supabase edge runtime needs them. Instead of changing how the app imports, the map sends every
// extensionless path the function reaches to its `.ts` file: `~/…` specifiers as exact keys,
// relative ones as URL keys (an import map remaps any import that resolves to that URL). npm
// packages get the version from package.json.
//
//   node scripts/supabase/build-function-imports.mjs          rewrite each deno.json
//   node scripts/supabase/build-function-imports.mjs --check  exit 1 if one is stale
//   node scripts/supabase/build-function-imports.mjs --files <name>
//                                                             print the files to deploy, as JSON

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const functionsDir = join(root, 'supabase', 'functions');
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

// Packages a function may import, and the npm name the runtime fetches.
const NPM_PACKAGES = ['zod', '@supabase/supabase-js'];

// Packages only a function uses, so the app does not carry them: their version is kept here.
// unpdf: the text of a PDF for E1 «З PDF» (the `ai` function).
const FUNCTION_ONLY_PACKAGES = { unpdf: '^3.0.0' };

const IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]/g;

const toPosix = path => path.split(sep).join('/');
const asRelative = path => (path.startsWith('.') ? path : `./${path}`);

const resolveFile = base => {
  if (existsSync(`${base}.ts`)) return `${base}.ts`;
  if (existsSync(join(base, 'index.ts'))) return join(base, 'index.ts');
  throw new Error(`Cannot resolve ${toPosix(relative(root, base))}`);
};

const isSource = name =>
  name.endsWith('.ts') && !name.endsWith('.test.ts') && !name.endsWith('.d.ts');

const buildFunction = name => {
  const dir = join(functionsDir, name);
  const imports = {};
  const files = new Set();
  const queue = readdirSync(dir)
    .filter(isSource)
    .map(file => join(dir, file));
  const fromDir = target => asRelative(toPosix(relative(dir, target)));

  while (queue.length > 0) {
    const file = queue.pop();
    if (files.has(file)) continue;
    files.add(file);
    const source = readFileSync(file, 'utf8');
    for (const [, specifier] of source.matchAll(IMPORT_RE)) {
      if (specifier.startsWith('~/')) {
        const target = resolveFile(join(root, 'src', specifier.slice(2)));
        imports[specifier] = fromDir(target);
        queue.push(target);
      } else if (specifier.startsWith('.')) {
        if (/\.[cm]?[jt]s$/.test(specifier)) continue;
        const base = resolve(dirname(file), specifier);
        const target = resolveFile(base);
        imports[fromDir(base)] = fromDir(target);
        queue.push(target);
      } else {
        const packageName = [...NPM_PACKAGES, ...Object.keys(FUNCTION_ONLY_PACKAGES)].find(
          known => specifier === known || specifier.startsWith(`${known}/`),
        );
        if (!packageName)
          throw new Error(`${toPosix(relative(root, file))}: ${specifier} is not allowed`);
        const version =
          FUNCTION_ONLY_PACKAGES[packageName] ?? packageJson.dependencies[packageName];
        imports[packageName] = `npm:${packageName}@${version}`;
      }
    }
  }

  const sorted = Object.fromEntries(Object.entries(imports).sort(([a], [b]) => a.localeCompare(b)));
  return {
    dir,
    map: `${JSON.stringify({ imports: sorted }, null, 2)}\n`,
    files: [...files].sort(),
  };
};

const functionNames = existsSync(functionsDir)
  ? readdirSync(functionsDir).filter(
      name => !name.startsWith('_') && statSync(join(functionsDir, name)).isDirectory(),
    )
  : [];

const args = process.argv.slice(2);

if (args[0] === '--files') {
  const built = buildFunction(args[1]);
  const deploy = [...built.files, join(built.dir, 'deno.json')].map(file =>
    toPosix(relative(root, file)),
  );
  console.log(JSON.stringify(deploy, null, 2));
  process.exit(0);
}

let stale = false;
for (const name of functionNames) {
  const built = buildFunction(name);
  const mapPath = join(built.dir, 'deno.json');
  const current = existsSync(mapPath) ? readFileSync(mapPath, 'utf8') : '';
  if (current === built.map) continue;
  if (args.includes('--check')) {
    console.error(
      `supabase/functions/${name}/deno.json is stale: run node scripts/supabase/build-function-imports.mjs`,
    );
    stale = true;
  } else {
    writeFileSync(mapPath, built.map);
    console.log(`wrote supabase/functions/${name}/deno.json`);
  }
}
if (stale) process.exit(1);
if (args.includes('--check')) console.log(`edge function import maps: ${functionNames.length} OK`);
