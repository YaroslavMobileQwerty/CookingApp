// A small JSON client shared by the App Store Connect and Google Play parts. Reads always go out;
// changes go out only with `apply`, otherwise they are printed as the plan.

export type Doc = Record<string, unknown>;

export type Log = (line: string) => void;

export type Http = (
  url: string,
  init: { method: string; headers: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>;

// A plain field rather than a parameter property: Node's type stripping does not support those.
export class StoreApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Apple answers `{ errors: [{ title, detail }] }`, Google `{ error: { message } }`.
export const describeError = (text: string): string => {
  try {
    const body = JSON.parse(text) as {
      errors?: { title?: string; detail?: string }[];
      error?: { message?: string } | string;
      error_description?: string;
    };
    if (body.errors?.length) return body.errors.map(e => e.detail ?? e.title).join('; ');
    if (typeof body.error === 'object' && body.error?.message) return body.error.message;
    if (body.error_description) return body.error_description;
    if (typeof body.error === 'string') return body.error;
  } catch {
    // Not JSON: fall through to the raw text.
  }
  return text.slice(0, 300);
};

export type ApiClient = {
  send: (method: string, path: string, body?: unknown) => Promise<Doc | null>;
  change: (
    what: string,
    method: string,
    path: string,
    body?: unknown,
    preview?: string,
  ) => Promise<Doc | null>;
  failures: string[];
};

const indent = (text: string) => text.replace(/^/gm, '      ');

export const createApiClient = ({
  base,
  headers,
  http,
  apply,
  log,
}: {
  base: string;
  headers: Record<string, string>;
  http: Http;
  apply: boolean;
  log: Log;
}): ApiClient => {
  const failures: string[] = [];

  // A GET that finds nothing answers null; every other failure throws.
  const send: ApiClient['send'] = async (method, path, body) => {
    const response = await http(base + path, {
      method,
      headers: body === undefined ? headers : { ...headers, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    if (method === 'GET' && response.status === 404) return null;
    if (!response.ok)
      throw new StoreApiError(
        response.status,
        `${method} ${path}: ${response.status} ${describeError(text)}`,
      );
    return text ? (JSON.parse(text) as Doc) : {};
  };

  // A failed change is recorded and the run goes on, so one refusal does not hide the rest.
  const change: ApiClient['change'] = async (what, method, path, body, preview) => {
    if (!apply) {
      const shown = preview ?? (body === undefined ? '' : JSON.stringify(body, null, 2));
      log(`  · ${what}\n    ${method} ${path}${shown ? `\n${indent(shown)}` : ''}`);
      return null;
    }
    try {
      const doc = await send(method, path, body);
      log(`  ✓ ${what}`);
      return doc ?? {};
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${what}: ${message}`);
      log(`  ✗ ${what}: ${message}`);
      return null;
    }
  };

  return { send, change, failures };
};

// JWT pieces shared by both stores.
export const base64url = (value: string | Buffer) => Buffer.from(value).toString('base64url');

export const jwtInput = (header: object, payload: object) =>
  `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;

// Drops fields with no value, so a PATCH never clears what is already in the store.
export const compact = <T extends Record<string, unknown>>(fields: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined && value !== ''),
  ) as Partial<T>;
