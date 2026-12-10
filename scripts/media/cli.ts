import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { thumbPath } from '~/domain/recipe/media';

import { encodePhoto } from './encode';

// `npm run media -- optimize [--dry-run] [--backup <folder>]`
//
// Brings every photo already in the `recipe-media` bucket to the shape `encode.ts` describes: the
// photo shrunk and recompressed in place (same path, so links and device caches keep working),
// its small copy in `thumb/`, and the blurhash written into the cover of each base recipe. Every
// file is first saved untouched under the backup folder (`.media-backup/` by default), and a
// second run encodes from that copy, never from a file it already shrank.
//
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (in .env.local).

const BUCKET = 'recipe-media';
const THUMB_FOLDER = '/thumb/';
const PARALLEL = 4;
const PAGE = 1000;
// A JPEG that shrinks by less than this is kept as it was.
const MIN_GAIN = 0.95;

const log = (line: string) => process.stdout.write(`${line}\n`);

const client = (): SupabaseClient => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (in .env.local) first.');
  return createClient(url, key, { auth: { persistSession: false } });
};

// Every file of the bucket under `prefix`, small copies left out.
const listFiles = async (db: SupabaseClient, prefix = ''): Promise<string[]> => {
  const files: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await db.storage.from(BUCKET).list(prefix, { limit: PAGE, offset });
    if (error) throw new Error(`list ${prefix}: ${error.message}`);
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      // A folder has no id.
      if (item.id === null) {
        if (item.name !== 'thumb') files.push(...(await listFiles(db, path)));
      } else if (!path.includes(THUMB_FOLDER)) {
        files.push(path);
      }
    }
    if (data.length < PAGE) return files;
  }
};

const original = async (db: SupabaseClient, path: string, backup: string): Promise<Uint8Array> => {
  const saved = join(backup, path);
  if (existsSync(saved)) return new Uint8Array(await readFile(saved));
  const { data, error } = await db.storage.from(BUCKET).download(path);
  if (error) throw new Error(`download ${path}: ${error.message}`);
  const bytes = new Uint8Array(await data.arrayBuffer());
  await mkdir(dirname(saved), { recursive: true });
  await writeFile(saved, bytes);
  return bytes;
};

const isJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8;

const upload = async (db: SupabaseClient, path: string, bytes: Uint8Array) => {
  const { error } = await db.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
  if (error) throw new Error(`upload ${path}: ${error.message}`);
};

interface Outcome {
  path: string;
  before: number;
  after: number;
  thumb: number;
  blurhash: string;
}

const optimizeOne = async (
  db: SupabaseClient,
  path: string,
  backup: string,
  dryRun: boolean,
): Promise<Outcome> => {
  const bytes = await original(db, path, backup);
  const encoded = await encodePhoto(bytes);
  const shrinks = !isJpeg(bytes) || encoded.photo.length < bytes.length * MIN_GAIN;
  if (!dryRun) {
    if (shrinks) await upload(db, path, encoded.photo);
    await upload(db, thumbPath(path), encoded.thumb);
  }
  return {
    path,
    before: bytes.length,
    after: shrinks ? encoded.photo.length : bytes.length,
    thumb: encoded.thumb.length,
    blurhash: encoded.blurhash,
  };
};

const inParallel = async <T, R>(items: T[], run: (item: T) => Promise<R>): Promise<R[]> => {
  const results: R[] = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await run(items[index] as T);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return results;
};

// The blurhash goes into the cover of base recipes only: a person's recipe syncs field by field
// from their devices, and a write from here would race it.
const writeBlurhashes = async (
  db: SupabaseClient,
  byPath: Map<string, string>,
  dryRun: boolean,
) => {
  const { data, error } = await db
    .from('recipes')
    .select('id, cover_photo')
    .is('author_id', null)
    .not('cover_photo', 'is', null);
  if (error) throw new Error(`recipes: ${error.message}`);
  let written = 0;
  for (const row of data as { id: string; cover_photo: { file?: string; blurhash?: string } }[]) {
    const hash = row.cover_photo.file ? byPath.get(row.cover_photo.file) : undefined;
    if (!hash || row.cover_photo.blurhash === hash) continue;
    written += 1;
    if (dryRun) continue;
    const { error: failed } = await db
      .from('recipes')
      .update({ cover_photo: { ...row.cover_photo, blurhash: hash } })
      .eq('id', row.id);
    if (failed) throw new Error(`recipe ${row.id}: ${failed.message}`);
  }
  return written;
};

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const optimize = async (args: string[]) => {
  const dryRun = args.includes('--dry-run');
  const backupAt = args.indexOf('--backup');
  const backup = backupAt >= 0 ? (args[backupAt + 1] ?? '') : '.media-backup';
  if (!backup) throw new Error('--backup needs a folder');
  const db = client();
  const paths = await listFiles(db);
  log(
    `${paths.length} photos${dryRun ? ' (dry run: nothing is uploaded)' : ''}; originals kept in ${backup}/`,
  );
  let done = 0;
  const outcomes = await inParallel(paths, async path => {
    const outcome = await optimizeOne(db, path, backup, dryRun);
    done += 1;
    log(
      `${done}/${paths.length} ${path}: ${kb(outcome.before)} → ${kb(outcome.after)}, copy ${kb(outcome.thumb)}`,
    );
    return outcome;
  });
  const sum = (pick: (outcome: Outcome) => number) =>
    outcomes.reduce((total, outcome) => total + pick(outcome), 0);
  const largest = Math.max(...outcomes.map(outcome => outcome.after));
  const covers = await writeBlurhashes(
    db,
    new Map(outcomes.map(outcome => [outcome.path, outcome.blurhash])),
    dryRun,
  );
  log(
    `Photos ${mb(sum(o => o.before))} → ${mb(sum(o => o.after))} (largest now ${kb(largest)}); ` +
      `small copies ${mb(sum(o => o.thumb))}, ${kb(sum(o => o.thumb) / Math.max(outcomes.length, 1))} each; ` +
      `blurhash in ${covers} covers.`,
  );
};

const [command, ...rest] = process.argv.slice(2);
if (command === 'optimize') {
  await optimize(rest);
} else {
  log('Usage: npm run media -- optimize [--dry-run] [--backup <folder>]');
  process.exitCode = 1;
}
