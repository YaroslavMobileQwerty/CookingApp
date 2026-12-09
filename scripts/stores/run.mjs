#!/usr/bin/env node
// Entry point of the store script: `npm run stores -- <command>`. Reuses the recipe-base resolver
// so the TypeScript runs straight in Node with type stripping.

import { register } from 'node:module';

register('../recipe-base/hooks.mjs', import.meta.url);

await import('./cli.ts');
