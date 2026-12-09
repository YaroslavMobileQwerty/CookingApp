// Google Play Console (docs/store-submission.md, section 4) through the Play Developer API:
// store details and listings in one edit, then the Data safety form from the CSV.

import { sign } from 'node:crypto';

import { BUNDLE_ID, LOCALES } from './answers';
import {
  type ApiClient,
  type Http,
  type Log,
  StoreApiError,
  base64url,
  compact,
  describeError,
  jwtInput,
} from './api';
import type { StoreLinks } from './appStore';
import type { Listing } from './listing';

export const PLAY_API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${BUNDLE_ID}`;

const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

export type ServiceAccount = { client_email: string; private_key: string; token_uri?: string };

// RS256 assertion for the OAuth JWT bearer flow of a service account.
export const googleAssertion = (account: ServiceAccount, now = Date.now()): string => {
  const iat = Math.floor(now / 1000);
  const input = jwtInput(
    { alg: 'RS256', typ: 'JWT' },
    {
      iss: account.client_email,
      scope: SCOPE,
      aud: account.token_uri ?? TOKEN_URL,
      iat,
      exp: iat + 3600,
    },
  );
  return `${input}.${base64url(sign('sha256', Buffer.from(input), account.private_key))}`;
};

export async function googleAccessToken(account: ServiceAccount, http: Http): Promise<string> {
  const response = await http(account.token_uri ?? TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: googleAssertion(account),
    }).toString(),
  });
  const text = await response.text();
  if (!response.ok)
    throw new StoreApiError(response.status, `Google не видав токен: ${describeError(text)}`);
  return (JSON.parse(text) as { access_token: string }).access_token;
}

export async function fillGooglePlay({
  client,
  listing,
  links,
  dataSafetyCsv,
  apply,
  log,
}: {
  client: ApiClient;
  listing: Listing;
  links: StoreLinks;
  dataSafetyCsv: string;
  apply: boolean;
  log: Log;
}): Promise<void> {
  // An edit is a draft: without --apply it is opened only to read the current state, then dropped.
  const edit = await client.send('POST', '/edits', {});
  const editId = String(edit?.id ?? '');
  if (!editId) throw new Error('Google Play не відкрив чернетку змін (edit).');
  const path = `/edits/${editId}`;

  try {
    log('4.2 · Store settings');
    const details = (await client.send('GET', `${path}/details`)) ?? {};
    await client.change('Мова за замовчуванням і контакти', 'PUT', `${path}/details`, {
      ...details,
      ...compact({
        defaultLanguage: 'en-US',
        contactEmail: links.supportEmail,
        contactWebsite: links.website,
      }),
    });

    log('4.3 · Сторінка магазину');
    for (const locale of LOCALES) {
      const texts = listing[locale] ?? {};
      const fields = compact({
        title: texts.name,
        shortDescription: texts.shortDescription,
        fullDescription: texts.fullDescription,
      });
      if (Object.keys(fields).length === 0) continue;
      const current = (await client.send('GET', `${path}/listings/${locale}`)) ?? {};
      await client.change(`${locale}: назва й описи`, 'PUT', `${path}/listings/${locale}`, {
        ...current,
        ...fields,
        language: locale,
      });
    }

    if (apply) {
      try {
        await client.send('POST', `${path}:commit`);
        log('  ✓ Чернетку збережено');
      } catch (error) {
        // Only when Google itself says the edit cannot be sent for review yet. A plain 403 is a
        // missing permission. Drop the draft and continue: Data safety is a separate call.
        const message = error instanceof Error ? error.message : '';
        if (message.includes('changesNotSentForReview')) {
          await client.send('POST', `${path}:commit?changesNotSentForReview=true`);
          log('  ✓ Чернетку збережено');
        } else {
          await client.send('DELETE', path).catch(() => undefined);
          log(`  ✗ Чернетку налаштувань не збережено: ${message}`);
        }
      }
    } else {
      await client.send('DELETE', path);
    }
  } catch (error) {
    await client.send('DELETE', path).catch(() => undefined);
    throw error;
  }

  log('4.4 · Data safety');
  const rows = dataSafetyCsv.trim().split('\n').length - 1;
  await client.change(
    'Анкета Data safety з CSV',
    'POST',
    '/dataSafety',
    { safetyLabels: dataSafetyCsv },
    `{ "safetyLabels": <CSV, ${rows} рядків; npm run stores -- csv> }`,
  );
}
