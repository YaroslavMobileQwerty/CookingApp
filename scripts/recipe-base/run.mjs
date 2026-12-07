#!/usr/bin/env node
// Entry point of the recipe-base pipeline: `node scripts/recipe-base/run.mjs <command>`
// (`npm run recipe-base -- <command>`). Registers the resolver, then runs cli.ts with Node's
// built-in type stripping.

import { register } from 'node:module';

register('./hooks.mjs', import.meta.url);

await import('./cli.ts');
