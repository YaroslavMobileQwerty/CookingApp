// Firebase App Check for the `ai` function (plan 5.5, owner decision 07.12.2026): the app sends
// an App Check token in `X-Firebase-AppCheck`, and the server checks it came from our app on a
// real device (Play Integrity on Android, App Attest / DeviceCheck on iOS).
//
// The token is a JWT signed with RS256 by Firebase. It is checked with WebCrypto against
// Firebase's public keys, so no dependency is needed:
// - header: `alg` RS256, `typ` JWT, a `kid` among the public keys;
// - payload: `iss` https://firebaseappcheck.googleapis.com/<project number>, `aud` includes
//   projects/<project number>, `exp` in the future; `sub` is the app id.
//
// Mode (`APP_CHECK_MODE` secret, docs/02-architecture.md, «Захист AI-функцій»):
// - off: nothing is checked (the default while FIREBASE_PROJECT_NUMBER is not set);
// - monitor: checked and logged, never refused (the default once the project number is set), so
//   the share of valid tokens can be seen before turning enforcement on;
// - enforce: a missing or invalid token is refused as `unauthorized`.

export const APP_CHECK_HEADER = 'x-firebase-appcheck';
export const JWKS_URL = 'https://firebaseappcheck.googleapis.com/v1/jwks';
// Firebase rotates its keys rarely; an unknown `kid` refetches at once.
const JWKS_TTL_MS = 6 * 60 * 60 * 1000;

export type AppCheckMode = 'off' | 'monitor' | 'enforce';

export type AppCheckResult =
  | { ok: true; appId: string }
  | { ok: false; reason: 'missing' | 'malformed' | 'signature' | 'claims' | 'expired' | 'keys' };

export interface AppCheckDeps {
  fetch: (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;
  now: () => number;
}

interface Jwk {
  kid: string;
  kty: string;
  n: string;
  e: string;
  alg?: string;
}

let cachedKeys: { keys: Jwk[]; at: number } | null = null;

// Only for tests: forget the keys between cases.
export const resetAppCheckKeys = () => {
  cachedKeys = null;
};

export const appCheckMode = (env: (key: string) => string | undefined): AppCheckMode => {
  const projectNumber = env('FIREBASE_PROJECT_NUMBER');
  if (!projectNumber) return 'off';
  const mode = env('APP_CHECK_MODE');
  return mode === 'off' || mode === 'enforce' ? mode : 'monitor';
};

const base64UrlBytes = (value: string): Uint8Array<ArrayBuffer> => {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
};

const decodeJson = (part: string): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(base64UrlBytes(part)));
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

const loadKeys = async (deps: AppCheckDeps, refresh: boolean): Promise<Jwk[]> => {
  if (!refresh && cachedKeys && deps.now() - cachedKeys.at < JWKS_TTL_MS) return cachedKeys.keys;
  const response = await deps.fetch(JWKS_URL);
  if (!response.ok) throw new Error('App Check keys unavailable');
  const body = (await response.json()) as { keys?: Jwk[] };
  const keys = (body.keys ?? []).filter(key => key.kty === 'RSA');
  cachedKeys = { keys, at: deps.now() };
  return keys;
};

const findKey = async (kid: string, deps: AppCheckDeps): Promise<Jwk | undefined> => {
  const known = (await loadKeys(deps, false)).find(key => key.kid === kid);
  return known ?? (await loadKeys(deps, true)).find(key => key.kid === kid);
};

export const verifyAppCheckToken = async (
  token: string | null,
  projectNumber: string,
  deps: AppCheckDeps,
): Promise<AppCheckResult> => {
  if (!token) return { ok: false, reason: 'missing' };
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'malformed' };
  const [headerPart, payloadPart, signaturePart] = parts as [string, string, string];
  const header = decodeJson(headerPart);
  const payload = decodeJson(payloadPart);
  if (!header || !payload) return { ok: false, reason: 'malformed' };
  if (header.alg !== 'RS256' || header.typ !== 'JWT' || typeof header.kid !== 'string') {
    return { ok: false, reason: 'malformed' };
  }

  let jwk: Jwk | undefined;
  try {
    jwk = await findKey(header.kid, deps);
  } catch {
    return { ok: false, reason: 'keys' };
  }
  if (!jwk) return { ok: false, reason: 'signature' };

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const isValid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    base64UrlBytes(signaturePart),
    new TextEncoder().encode(`${headerPart}.${payloadPart}`),
  );
  if (!isValid) return { ok: false, reason: 'signature' };

  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (
    payload.iss !== `https://firebaseappcheck.googleapis.com/${projectNumber}` ||
    !audience.includes(`projects/${projectNumber}`) ||
    typeof payload.sub !== 'string'
  ) {
    return { ok: false, reason: 'claims' };
  }
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= deps.now()) {
    return { ok: false, reason: 'expired' };
  }
  return { ok: true, appId: payload.sub };
};

// The decision for one request: `true` lets it through.
export const passesAppCheck = async (
  token: string | null,
  env: (key: string) => string | undefined,
  deps: AppCheckDeps,
  log: (message: string, detail?: unknown) => void,
): Promise<boolean> => {
  const mode = appCheckMode(env);
  if (mode === 'off') return true;
  const result = await verifyAppCheckToken(token, env('FIREBASE_PROJECT_NUMBER') ?? '', deps);
  if (result.ok) return true;
  log('ai.appCheck refused a token', { mode, reason: result.reason });
  return mode !== 'enforce';
};
