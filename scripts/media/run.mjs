#!/usr/bin/env node
// Entry point of the media script: `npm run media -- <command>`. Reuses the recipe-base resolver
// so the TypeScript runs straight in Node with type stripping (Node 22.18+).

import { register } from 'node:module';

register('../recipe-base/hooks.mjs', import.meta.url);

await import('./cli.ts');
