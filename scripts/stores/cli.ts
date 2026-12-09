// Fills the store records from docs/store-submission.md.
//
//   npm run stores -- check              texts and the Data safety CSV, offline
//   npm run stores -- csv [--out file]   the Data safety CSV for Play Console «Import from CSV»
//   npm run stores -- apple [--apply]    App Store Connect
//   npm run stores -- google [--apply]   Google Play Console
//   npm run stores -- all [--apply]      both
//
// Without --apply the script reads the stores and prints what it would change. Keys and contacts
// come from .env.local (see .env.example); the script never prints them.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { MANUAL_STEPS, STORE_PAGES } from './answers';
import { type ApiClient, type Http, createApiClient } from './api';
import { APP_STORE_API, type StoreLinks, appStoreToken, fillAppStore } from './appStore';
import { dataSafetyCsv } from './dataSafetyCsv';
import { PLAY_API, type ServiceAccount, fillGooglePlay, googleAccessToken } from './googlePlay';
import { type Listing, appStoreListingProblems, listingProblems } from './listing';

const here = dirname(fileURLToPath(import.meta.url));
const LISTING_FILE = join(here, 'listing.json');

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { apply: { type: 'boolean', default: false }, out: { type: 'string' } },
});
const command = positionals[0];
const apply = values.apply ?? false;
const log = (line: string) => process.stdout.write(`${line}\n`);
const http: Http = (url, init) => fetch(url, init);

const fail = (lines: string[]): never => {
  for (const line of lines) process.stderr.write(`${line}\n`);
  process.exit(1);
};

const env = (name: string) => process.env[name]?.trim() || undefined;

// Names in, values out in the same order; exits when any is missing.
const requireEnv = <const Names extends readonly string[]>(names: Names) => {
  const missing = names.filter(name => !env(name));
  if (missing.length > 0)
    fail([`Задайте в .env.local: ${missing.join(', ')} (зразок у .env.example).`]);
  return names.map(name => env(name) as string) as { [K in keyof Names]: string };
};

const links: StoreLinks = {
  privacyUrl: STORE_PAGES.privacyUrl,
  termsUrl: env('STORE_TERMS_URL'),
  supportUrl: STORE_PAGES.supportUrl,
  supportEmail: env('STORE_SUPPORT_EMAIL'),
  website: env('STORE_WEBSITE'),
  copyright: env('STORE_COPYRIGHT'),
};

const loadListing = (): Listing => {
  if (!existsSync(LISTING_FILE)) {
    log(
      'Текстів сторінок ще немає (scripts/stores/listing.json): тексти в магазинах не зміняться.\n',
    );
    return {};
  }
  const listing = JSON.parse(readFileSync(LISTING_FILE, 'utf8')) as Listing;
  const problems = listingProblems(listing);
  if (problems.length > 0) fail(['listing.json:', ...problems.map(p => `  ${p}`)]);
  return listing;
};

const finish = (client: ApiClient, store: keyof typeof MANUAL_STEPS) => {
  log('\nВручну, у консолі:');
  for (const step of MANUAL_STEPS[store]) log(`  – ${step}`);
  if (!apply) log('\nЦе план: нічого не записано. Щоб записати, запустіть ще раз з --apply.');
  if (client.failures.length > 0)
    fail([`\nНе вдалося (${client.failures.length}):`, ...client.failures.map(f => `  ${f}`)]);
};

const runApple = async (listing: Listing) => {
  const problems = appStoreListingProblems(listing, links);
  if (problems.length > 0) fail(['listing.json, App Store:', ...problems.map(p => `  ${p}`)]);
  const [keyId, issuerId, keyPath] = requireEnv([
    'ASC_KEY_ID',
    'ASC_ISSUER_ID',
    'ASC_PRIVATE_KEY_PATH',
  ]);
  const token = appStoreToken({ keyId, issuerId, privateKey: readFileSync(keyPath, 'utf8') });
  const client = createApiClient({
    base: APP_STORE_API,
    headers: { Authorization: `Bearer ${token}` },
    http,
    apply,
    log,
  });
  log(`App Store Connect${apply ? '' : ' (план)'}\n`);
  await fillAppStore({
    client,
    listing,
    links,
    reviewContact: {
      contactFirstName: env('ASC_REVIEW_FIRST_NAME'),
      contactLastName: env('ASC_REVIEW_LAST_NAME'),
      contactPhone: env('ASC_REVIEW_PHONE'),
      contactEmail: env('ASC_REVIEW_EMAIL'),
    },
    log,
  });
  finish(client, 'apple');
};

const runGoogle = async (listing: Listing) => {
  const [accountPath] = requireEnv(['GOOGLE_PLAY_SERVICE_ACCOUNT_PATH']);
  const account = JSON.parse(readFileSync(accountPath, 'utf8')) as ServiceAccount;
  const token = await googleAccessToken(account, http);
  const client = createApiClient({
    base: PLAY_API,
    headers: { Authorization: `Bearer ${token}` },
    http,
    apply,
    log,
  });
  log(`\nGoogle Play Console${apply ? '' : ' (план)'}\n`);
  await fillGooglePlay({ client, listing, links, dataSafetyCsv: dataSafetyCsv(), apply, log });
  finish(client, 'google');
};

const main = async () => {
  switch (command) {
    case 'check': {
      const listing = loadListing();
      const languages = Object.keys(listing);
      log(`Тексти: ${languages.length > 0 ? languages.join(', ') : 'немає'}.`);
      const problems = appStoreListingProblems(listing, links);
      for (const problem of problems) log(`  ${problem}`);
      log(`CSV для Data safety: ${dataSafetyCsv().trim().split('\n').length - 1} рядків.`);
      if (problems.length > 0) process.exit(1);
      return;
    }
    case 'csv': {
      if (values.out) {
        writeFileSync(values.out, dataSafetyCsv());
        log(`Записано ${values.out}`);
      } else process.stdout.write(dataSafetyCsv());
      return;
    }
    case 'apple':
      return runApple(loadListing());
    case 'google':
      return runGoogle(loadListing());
    case 'all': {
      const listing = loadListing();
      await runApple(listing);
      return runGoogle(listing);
    }
    default:
      fail([
        'Команди: check | csv [--out файл] | apple | google | all, з --apply — записати.',
        'Докладно: docs/store-submission.md, розділ 7.',
      ]);
  }
};

main().catch((error: unknown) => fail([error instanceof Error ? error.message : String(error)]));
