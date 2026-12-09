import { generateKeyPairSync, verify } from 'node:crypto';

import { AGE_RATING, REVIEW_NOTES } from '../answers';
import { type Http, createApiClient } from '../api';
import { APP_STORE_API, appStoreToken, fillAppStore } from '../appStore';
import { dataSafetyCsv, dataSafetyRows } from '../dataSafetyCsv';
import { PLAY_API, fillGooglePlay, googleAssertion } from '../googlePlay';
import { appStoreListingProblems, listingProblems } from '../listing';

type Call = { method: string; path: string; body?: unknown };

// A store that answers from a route table and records every request.
const fakeStore = (base: string, routes: Record<string, unknown>) => {
  const calls: Call[] = [];
  const http: Http = async (url, init) => {
    const path = url.slice(base.length);
    calls.push({ method: init.method, path, body: init.body ? JSON.parse(init.body) : undefined });
    const key = `${init.method} ${path}`;
    const found = key in routes;
    return {
      ok: found,
      status: found ? 200 : 404,
      text: async () =>
        found ? JSON.stringify(routes[key] ?? {}) : '{"errors":[{"detail":"not found"}]}',
    };
  };
  const writes = () => calls.filter(c => c.method !== 'GET');
  return { http, calls, writes };
};

// The three parts of a JWT.
const jwtParts = (token: string) => {
  const [header = '', payload = '', signature = ''] = token.split('.');
  return { header, payload, signature };
};

const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

describe('Data safety CSV', () => {
  const rows = dataSafetyRows();
  const value = (question: string, response = '') =>
    rows.find(([q, r]) => q === question && r === response)?.[2];
  const usage = (type: string, question: string, response = '') =>
    value(`PSL_DATA_USAGE_RESPONSES:${type}:${question}`, response);

  it('has the rows of Google’s sample file', () => {
    // 3 general questions, 38 data types, 19 usage rows per type.
    expect(rows).toHaveLength(3 + 38 + 38 * 19);
    expect(dataSafetyCsv().split('\n')[0]).toBe(
      'Question ID (machine readable),Response ID (machine readable),Response value,Answer requirement,Human-friendly question label',
    );
  });

  it('marks the collected types and nothing else', () => {
    expect(value('PSL_DATA_TYPES_PERSONAL', 'PSL_EMAIL')).toBe('TRUE');
    expect(value('PSL_DATA_TYPES_IDENTIFIERS', 'PSL_DEVICE_ID')).toBe('TRUE');
    expect(value('PSL_DATA_TYPES_LOCATION', 'PSL_PRECISE_LOCATION')).toBe('');
    expect(value('PSL_DATA_TYPES_CONTACTS', 'PSL_CONTACTS')).toBe('');
    expect(value('PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT')).toBe('TRUE');
  });

  it('answers the usage questions from store-submission 4.4', () => {
    expect(
      usage('PSL_EMAIL', 'PSL_DATA_USAGE_COLLECTION_AND_SHARING', 'PSL_DATA_USAGE_ONLY_COLLECTED'),
    ).toBe('TRUE');
    expect(usage('PSL_EMAIL', 'PSL_DATA_USAGE_EPHEMERAL')).toBe('FALSE');
    expect(
      usage('PSL_EMAIL', 'DATA_USAGE_USER_CONTROL', 'PSL_DATA_USAGE_USER_CONTROL_OPTIONAL'),
    ).toBe('TRUE');
    expect(usage('PSL_EMAIL', 'DATA_USAGE_COLLECTION_PURPOSE', 'PSL_ACCOUNT_MANAGEMENT')).toBe(
      'TRUE',
    );
    expect(usage('PSL_EMAIL', 'DATA_USAGE_COLLECTION_PURPOSE', 'PSL_APP_FUNCTIONALITY')).toBe('');
    expect(
      usage('PSL_CRASH_LOGS', 'DATA_USAGE_USER_CONTROL', 'PSL_DATA_USAGE_USER_CONTROL_REQUIRED'),
    ).toBe('TRUE');
    expect(usage('PSL_CONTACTS', 'PSL_DATA_USAGE_EPHEMERAL')).toBe('');
  });

  it('shares nothing', () => {
    const shared = rows.filter(
      ([q, r]) => q.endsWith(':DATA_USAGE_SHARING_PURPOSE') || r === 'PSL_DATA_USAGE_ONLY_SHARED',
    );
    expect(shared.length).toBeGreaterThan(0);
    expect(shared.every(([, , v]) => v === '')).toBe(true);
  });

  it('refuses a data type Google does not know', () => {
    expect(() =>
      dataSafetyRows({
        encryptedInTransit: true,
        userCanRequestDeletion: true,
        collected: { PSL_SHOE_SIZE: { optional: true, purposes: ['ANALYTICS'] } } as never,
      }),
    ).toThrow('PSL_SHOE_SIZE');
  });
});

describe('listing checks', () => {
  it('reports limits, unknown languages and spaced keywords', () => {
    const problems = listingProblems({
      uk: { name: 'Н'.repeat(31), keywords: 'суп, борщ' },
      fr: { name: 'Recette' },
    } as never);
    expect(problems).toEqual([
      'uk.name: 31 символів, ліміт 30',
      'uk.keywords: ключові слова — через кому без пробілів',
      expect.stringContaining('fr: мови немає'),
    ]);
  });

  it('wants the terms and privacy links in an App Store description', () => {
    const listing = { 'en-US': { description: 'Cook. Terms: https://x.app/terms' } };
    expect(
      appStoreListingProblems(listing, {
        termsUrl: 'https://x.app/terms',
        privacyUrl: 'https://x.app/privacy',
      }),
    ).toEqual(['en-US.description: немає посилання https://x.app/privacy']);
    expect(appStoreListingProblems({}, {})).toEqual([]);
  });
});

describe('tokens', () => {
  it('signs the App Store Connect token with ES256', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    const token = appStoreToken(
      { keyId: 'KEY', issuerId: 'ISSUER', privateKey: pem },
      1_000_000_000,
    );
    const { header, payload, signature } = jwtParts(token);
    expect(decode(header)).toEqual({ alg: 'ES256', kid: 'KEY', typ: 'JWT' });
    expect(decode(payload)).toEqual({
      iss: 'ISSUER',
      iat: 1_000_000,
      exp: 1_000_900,
      aud: 'appstoreconnect-v1',
    });
    const ok = verify(
      'sha256',
      Buffer.from(`${header}.${payload}`),
      { key: publicKey, dsaEncoding: 'ieee-p1363' },
      Buffer.from(signature, 'base64url'),
    );
    expect(ok).toBe(true);
  });

  it('signs the Google assertion with RS256', () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    const { header, payload, signature } = jwtParts(
      googleAssertion(
        { client_email: 'bot@project.iam.gserviceaccount.com', private_key: pem },
        1_000_000_000,
      ),
    );
    expect(decode(header)).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(decode(payload)).toMatchObject({
      iss: 'bot@project.iam.gserviceaccount.com',
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: 'https://oauth2.googleapis.com/token',
      exp: 1_003_600,
    });
    expect(
      verify(
        'sha256',
        Buffer.from(`${header}.${payload}`),
        publicKey,
        Buffer.from(signature, 'base64url'),
      ),
    ).toBe(true);
  });
});

describe('App Store Connect', () => {
  const routes = {
    'GET /v1/apps?filter[bundleId]=com.yarapps.cookingapp': {
      data: [{ id: 'app1', type: 'apps' }],
    },
    'PATCH /v1/apps/app1': {},
    'GET /v1/apps/app1/appInfos': {
      data: [
        { id: 'live', type: 'appInfos', attributes: { state: 'READY_FOR_DISTRIBUTION' } },
        { id: 'info1', type: 'appInfos', attributes: { state: 'PREPARE_FOR_SUBMISSION' } },
      ],
    },
    'PATCH /v1/appInfos/info1': {},
    'GET /v1/appInfos/info1/appInfoLocalizations': {
      data: [{ id: 'loc-en', type: 'appInfoLocalizations', attributes: { locale: 'en-US' } }],
    },
    'PATCH /v1/appInfoLocalizations/loc-en': {},
    'POST /v1/appInfoLocalizations': {},
    'GET /v1/appInfos/info1/ageRatingDeclaration': {
      data: { id: 'age1', type: 'ageRatingDeclarations' },
    },
    'PATCH /v1/ageRatingDeclarations/age1': {},
    'GET /v1/apps/app1/appStoreVersions?filter[platform]=IOS&filter[appVersionState]=PREPARE_FOR_SUBMISSION,DEVELOPER_REJECTED,REJECTED,METADATA_REJECTED':
      { data: [{ id: 'v1', type: 'appStoreVersions' }] },
    'PATCH /v1/appStoreVersions/v1': {},
    'GET /v1/appStoreVersions/v1/appStoreVersionLocalizations': { data: [] },
    'POST /v1/appStoreVersionLocalizations': {},
    'POST /v1/appStoreReviewDetails': {},
  };
  const listing = { uk: { name: 'Кухня', description: 'Опис' } };
  const links = {
    privacyUrl: 'https://x.app/privacy',
    supportUrl: 'https://x.app/help',
    copyright: '2026 X',
  };

  const run = async (apply: boolean) => {
    const store = fakeStore(APP_STORE_API, routes);
    const lines: string[] = [];
    const client = createApiClient({
      base: APP_STORE_API,
      headers: {},
      http: store.http,
      apply,
      log: l => void lines.push(l),
    });
    await fillAppStore({
      client,
      listing,
      links,
      reviewContact: { contactFirstName: 'Ім’я' },
      log: l => void lines.push(l),
    });
    return { ...store, lines, client };
  };

  it('only reads and prints the plan without --apply', async () => {
    const { writes, lines } = await run(false);
    expect(writes()).toEqual([]);
    expect(lines.join('\n')).toContain('PATCH /v1/ageRatingDeclarations/age1');
  });

  it('writes the answers with --apply', async () => {
    const { writes, client } = await run(true);
    const body = (method: string, path: string) =>
      writes().find(c => c.method === method && c.path === path)?.body as {
        data: Record<string, unknown>;
      };

    expect(client.failures).toEqual([]);
    expect(body('PATCH', '/v1/apps/app1').data.attributes).toEqual({
      contentRightsDeclaration: 'USES_THIRD_PARTY_CONTENT',
    });
    expect(body('PATCH', '/v1/appInfos/info1').data.relationships).toEqual({
      primaryCategory: { data: { type: 'appCategories', id: 'FOOD_AND_DRINK' } },
      secondaryCategory: { data: { type: 'appCategories', id: 'LIFESTYLE' } },
    });
    expect(body('PATCH', '/v1/ageRatingDeclarations/age1').data.attributes).toEqual(AGE_RATING);
    // en-US exists: only the privacy link goes; uk is new and has a name, so it is created.
    expect(body('PATCH', '/v1/appInfoLocalizations/loc-en').data.attributes).toEqual({
      privacyPolicyUrl: links.privacyUrl,
    });
    expect(body('POST', '/v1/appInfoLocalizations').data.attributes).toEqual({
      locale: 'uk',
      name: 'Кухня',
      privacyPolicyUrl: links.privacyUrl,
    });
    expect(body('PATCH', '/v1/appStoreVersions/v1').data.attributes).toEqual({
      releaseType: 'MANUAL',
      copyright: '2026 X',
    });
    expect(body('POST', '/v1/appStoreVersionLocalizations').data.attributes).toEqual({
      locale: 'uk',
      description: 'Опис',
      supportUrl: links.supportUrl,
    });
    expect(body('POST', '/v1/appStoreReviewDetails').data).toMatchObject({
      attributes: { contactFirstName: 'Ім’я', demoAccountRequired: false, notes: REVIEW_NOTES },
      relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: 'v1' } } },
    });
  });

  it('stops when the app record does not exist yet', async () => {
    const store = fakeStore(APP_STORE_API, {});
    const client = createApiClient({
      base: APP_STORE_API,
      headers: {},
      http: store.http,
      apply: true,
      log: () => {},
    });
    await expect(
      fillAppStore({ client, listing: {}, links: {}, reviewContact: {}, log: () => {} }),
    ).rejects.toThrow('Створіть запис');
  });
});

describe('Google Play', () => {
  const routes = {
    'POST /edits': { id: 'e1' },
    'GET /edits/e1/details': { defaultLanguage: 'uk', contactPhone: '+1' },
    'PUT /edits/e1/details': {},
    'PUT /edits/e1/listings/de-DE': {},
    'POST /edits/e1:commit': {},
    'DELETE /edits/e1': {},
    'POST /dataSafety': {},
  };
  const listing = { 'de-DE': { name: 'Küche', shortDescription: 'Kochen' } };

  const run = async (apply: boolean) => {
    const store = fakeStore(PLAY_API, routes);
    const client = createApiClient({
      base: PLAY_API,
      headers: {},
      http: store.http,
      apply,
      log: () => {},
    });
    await fillGooglePlay({
      client,
      listing,
      links: { supportEmail: 'help@x.app' },
      dataSafetyCsv: dataSafetyCsv(),
      apply,
      log: () => {},
    });
    return { ...store, client };
  };

  it('opens a draft to read and drops it without --apply', async () => {
    const { writes } = await run(false);
    expect(writes().map(c => `${c.method} ${c.path}`)).toEqual(['POST /edits', 'DELETE /edits/e1']);
  });

  it('saves details, listings and Data safety with --apply', async () => {
    const { writes, client } = await run(true);
    expect(client.failures).toEqual([]);
    expect(writes().map(c => `${c.method} ${c.path}`)).toEqual([
      'POST /edits',
      'PUT /edits/e1/details',
      'PUT /edits/e1/listings/de-DE',
      'POST /edits/e1:commit',
      'POST /dataSafety',
    ]);
    const body = (path: string) => writes().find(c => c.path === path)?.body;
    expect(body('/edits/e1/details')).toEqual({
      defaultLanguage: 'en-US',
      contactPhone: '+1',
      contactEmail: 'help@x.app',
    });
    expect(body('/edits/e1/listings/de-DE')).toEqual({
      title: 'Küche',
      shortDescription: 'Kochen',
      language: 'de-DE',
    });
    expect(body('/dataSafety')).toEqual({ safetyLabels: dataSafetyCsv() });
  });

  it('saves without review only when Google names that parameter', async () => {
    const calls: string[] = [];
    const http: Http = async (url, init) => {
      const path = url.slice(PLAY_API.length);
      calls.push(`${init.method} ${path}`);
      if (path === '/edits/e1:commit') {
        return {
          ok: false,
          status: 400,
          text: async () =>
            '{"error":{"message":"Set changesNotSentForReview to commit this edit."}}',
        };
      }
      const key = `${init.method} ${path}`;
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(routes[key as keyof typeof routes] ?? {}),
      };
    };
    const client = createApiClient({
      base: PLAY_API,
      headers: {},
      http,
      apply: true,
      log: () => {},
    });
    await fillGooglePlay({
      client,
      listing: {},
      links: { supportEmail: 'help@x.app' },
      dataSafetyCsv: dataSafetyCsv(),
      apply: true,
      log: () => {},
    });
    expect(calls).toContain('POST /edits/e1:commit?changesNotSentForReview=true');
    expect(client.failures).toEqual([]);
  });

  it('still sends Data safety when Google refuses to save the store-settings draft', async () => {
    const calls: string[] = [];
    const http: Http = async (url, init) => {
      const path = url.slice(PLAY_API.length);
      calls.push(`${init.method} ${path}`);
      if (path === '/edits/e1:commit') {
        return {
          ok: false,
          status: 403,
          text: async () => '{"error":{"message":"The caller does not have permission"}}',
        };
      }
      const key = `${init.method} ${path}`;
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(routes[key as keyof typeof routes] ?? {}),
      };
    };
    const client = createApiClient({
      base: PLAY_API,
      headers: {},
      http,
      apply: true,
      log: () => {},
    });
    await fillGooglePlay({
      client,
      listing: {},
      links: { supportEmail: 'help@x.app' },
      dataSafetyCsv: dataSafetyCsv(),
      apply: true,
      log: () => {},
    });
    expect(calls).toContain('DELETE /edits/e1');
    expect(calls).toContain('POST /dataSafety');
    expect(calls.some(call => call.includes('changesNotSentForReview'))).toBe(false);
  });
});
