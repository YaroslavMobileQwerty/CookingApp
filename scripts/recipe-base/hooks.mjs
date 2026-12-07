// Module resolution for running the pipeline's TypeScript straight in Node (type stripping, Node
// 22.18+): `~/…` goes to `src/…`, and extensionless relative imports find their `.ts` file, the
// way Metro and Jest resolve them in the app.

import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const find = base => [`${base}.ts`, join(base, 'index.ts')].find(path => existsSync(path));

export async function resolve(specifier, context, next) {
  if (specifier.startsWith('~/')) {
    const file = find(join(root, 'src', specifier.slice(2)));
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
  }
  if (
    specifier.startsWith('.') &&
    context.parentURL?.endsWith('.ts') &&
    !/\.[cm]?[jt]s(on)?$/.test(specifier)
  ) {
    const file = find(join(dirname(fileURLToPath(context.parentURL)), specifier));
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
  }
  return next(specifier, context);
}
