/**
 * @jest-environment node
 */
import {
  appCheckMode,
  type AppCheckDeps,
  JWKS_URL,
  passesAppCheck,
  resetAppCheckKeys,
  verifyAppCheckToken,
} from '../appCheck';

const PROJECT = '123456789';
const NOW = 1_800_000_000_000;

const base64Url = (bytes: Uint8Array | string): string =>
  Buffer.from(typeof bytes === 'string' ? bytes : bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const setup = async () => {
  const pair = (await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const sign = async (payload: Record<string, unknown>, header: Record<string, unknown> = {}) => {
    const head = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'k1', ...header }));
    const body = base64Url(JSON.stringify(payload));
    const signature = await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      pair.privateKey,
      new TextEncoder().encode(`${head}.${body}`),
    );
    return `${head}.${body}.${base64Url(new Uint8Array(signature))}`;
  };
  const fetch = jest.fn(async (url: string) => {
    expect(url).toBe(JWKS_URL);
    return { ok: true, json: async () => ({ keys: [{ ...jwk, kid: 'k1' }] }) };
  });
  const deps: AppCheckDeps = { fetch, now: () => NOW };
  return { sign, deps, fetch };
};

const valid = {
  iss: `https://firebaseappcheck.googleapis.com/${PROJECT}`,
  aud: [`projects/${PROJECT}`, 'projects/cooking-app'],
  sub: '1:123456789:android:abc',
  exp: NOW / 1000 + 3600,
};

beforeEach(() => resetAppCheckKeys());

describe('App Check token', () => {
  it('accepts a token Firebase signed for this project', async () => {
    const { sign, deps } = await setup();
    await expect(verifyAppCheckToken(await sign(valid), PROJECT, deps)).resolves.toEqual({
      ok: true,
      appId: valid.sub,
    });
  });

  it('refuses a missing, foreign, expired or forged token', async () => {
    const { sign, deps } = await setup();
    await expect(verifyAppCheckToken(null, PROJECT, deps)).resolves.toMatchObject({
      reason: 'missing',
    });
    await expect(
      verifyAppCheckToken(await sign({ ...valid, aud: ['projects/other'] }), PROJECT, deps),
    ).resolves.toMatchObject({ reason: 'claims' });
    await expect(
      verifyAppCheckToken(await sign({ ...valid, exp: NOW / 1000 - 1 }), PROJECT, deps),
    ).resolves.toMatchObject({ reason: 'expired' });
    const token = await sign(valid);
    const forged = `${token.split('.').slice(0, 2).join('.')}.${base64Url('not a signature')}`;
    await expect(verifyAppCheckToken(forged, PROJECT, deps)).resolves.toMatchObject({
      reason: 'signature',
    });
    await expect(
      verifyAppCheckToken(await sign(valid, { alg: 'none' }), PROJECT, deps),
    ).resolves.toMatchObject({ reason: 'malformed' });
  });

  it('keeps the public keys between requests', async () => {
    const { sign, deps, fetch } = await setup();
    await verifyAppCheckToken(await sign(valid), PROJECT, deps);
    await verifyAppCheckToken(await sign(valid), PROJECT, deps);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe('App Check mode', () => {
  const env =
    (values: Record<string, string>) =>
    (key: string): string | undefined =>
      values[key];

  it('is off without a project number and watches by default once it is set', () => {
    expect(appCheckMode(env({}))).toBe('off');
    expect(appCheckMode(env({ FIREBASE_PROJECT_NUMBER: PROJECT }))).toBe('monitor');
    expect(appCheckMode(env({ FIREBASE_PROJECT_NUMBER: PROJECT, APP_CHECK_MODE: 'enforce' }))).toBe(
      'enforce',
    );
  });

  it('refuses a bad token only when enforced, and logs it either way', async () => {
    const { deps } = await setup();
    const log = jest.fn();
    await expect(
      passesAppCheck(null, env({ FIREBASE_PROJECT_NUMBER: PROJECT }), deps, log),
    ).resolves.toBe(true);
    await expect(
      passesAppCheck(
        null,
        env({ FIREBASE_PROJECT_NUMBER: PROJECT, APP_CHECK_MODE: 'enforce' }),
        deps,
        log,
      ),
    ).resolves.toBe(false);
    expect(log).toHaveBeenCalledTimes(2);
    await expect(passesAppCheck(null, env({}), deps, log)).resolves.toBe(true);
  });
});
