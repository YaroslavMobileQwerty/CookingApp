import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { WorkStore } from './pipeline';
import type { QueuedName } from './products';
import type { PipelineRecord } from './record';

// The pipeline's work folder: one JSON file per recipe in `recipes/`, the product-name queue in
// `products-queue.json`. Writes go through a temporary file, so a stopped run never leaves half a
// record. The folder is outside git (`scripts/recipe-base/work/`).

const writeJson = async (path: string, value: unknown) => {
  const temporary = `${path}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`);
  await rename(temporary, path);
};

export const createWorkStore = (folder: string): WorkStore => {
  const recipes = join(folder, 'recipes');
  const queuePath = join(folder, 'products-queue.json');
  return {
    all: async () => {
      await mkdir(recipes, { recursive: true });
      const names = (await readdir(recipes)).filter(name => name.endsWith('.json')).sort();
      return Promise.all(
        names.map(
          async name => JSON.parse(await readFile(join(recipes, name), 'utf8')) as PipelineRecord,
        ),
      );
    },
    save: async record => {
      await mkdir(recipes, { recursive: true });
      await writeJson(join(recipes, `${record.id}.json`), record);
    },
    queue: async () => {
      try {
        return JSON.parse(await readFile(queuePath, 'utf8')) as QueuedName[];
      } catch {
        return [];
      }
    },
    saveQueue: async queue => {
      await mkdir(folder, { recursive: true });
      await writeJson(queuePath, queue);
    },
  };
};

export const memoryWorkStore = (
  initial: PipelineRecord[] = [],
): WorkStore & {
  records: Map<string, PipelineRecord>;
} => {
  const records = new Map(initial.map(record => [record.id, record]));
  let queue: QueuedName[] = [];
  return {
    records,
    all: async () => [...records.values()],
    save: async record => {
      records.set(record.id, record);
    },
    queue: async () => queue,
    saveQueue: async next => {
      queue = next;
    },
  };
};
