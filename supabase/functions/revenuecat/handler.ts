// The `revenuecat` edge function without Deno: RevenueCat calls it on every subscription event,
// and it keeps `subscriptions` current, which the `ai` function checks (plan 3.4). Tested in jest;
// `index.ts` wires the real dependencies.
//
// The app configures RevenueCat with the Supabase user id as the app user id, so the event names
// our user directly. Events for an id that is not a Supabase user (RevenueCat's own anonymous
// ids) change nothing.

// The entitlement every plan unlocks (docs/02-architecture.md, «Покупки»).
export const ENTITLEMENT = 'cookingapp_pro';

// Events after which the subscription runs until the event's `expiration_at_ms`.
const EXTENDING = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'PRODUCT_CHANGE',
  'UNCANCELLATION',
  'NON_RENEWING_PURCHASE',
  'SUBSCRIPTION_EXTENDED',
  'TEMPORARY_ENTITLEMENT_GRANT',
  'REFUND_REVERSED',
]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface RevenueCatEvent {
  type?: unknown;
  app_user_id?: unknown;
  original_app_user_id?: unknown;
  aliases?: unknown;
  entitlement_ids?: unknown;
  expiration_at_ms?: unknown;
  purchased_at_ms?: unknown;
  transferred_from?: unknown;
  transferred_to?: unknown;
}

export interface RevenueCatDeps {
  // The value RevenueCat sends in `Authorization`; null when the secret is not set.
  expectedAuthorization: string | null;
  record: (
    userId: string,
    kind: 'extend' | 'expire',
    until: Date,
    paidAt: Date | null,
  ) => Promise<void>;
  transfer: (fromUser: string, toUser: string) => Promise<void>;
  logError: (message: string, error?: unknown) => void;
}

export interface WebhookReply {
  status: number;
  body: unknown;
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const ourUser = (ids: string[]): string | null => ids.find(id => UUID.test(id)) ?? null;

const time = (value: unknown): Date | null =>
  typeof value === 'number' && Number.isFinite(value) ? new Date(value) : null;

// Same length and every character equal, without stopping at the first difference.
const sameSecret = (given: string, expected: string): boolean => {
  if (given.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= given.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
};

const done = (outcome: string): WebhookReply => ({ status: 200, body: { outcome } });

export const handleRevenueCatEvent = async (
  authorization: string | null,
  body: unknown,
  deps: RevenueCatDeps,
): Promise<WebhookReply> => {
  if (!deps.expectedAuthorization) return { status: 503, body: { error: 'not_configured' } };
  if (!authorization || !sameSecret(authorization, deps.expectedAuthorization)) {
    return { status: 401, body: { error: 'unauthorized' } };
  }
  const event = (body as { event?: RevenueCatEvent } | null)?.event;
  if (!event || typeof event.type !== 'string') {
    return { status: 400, body: { error: 'bad_request' } };
  }

  const entitlements = strings(event.entitlement_ids);
  if (entitlements.length > 0 && !entitlements.includes(ENTITLEMENT)) return done('ignored');

  if (event.type === 'TRANSFER') {
    const from = ourUser(strings(event.transferred_from));
    const to = ourUser(strings(event.transferred_to));
    if (!from || !to) return done('ignored');
    await deps.transfer(from, to);
    return done('transferred');
  }

  const userId = ourUser([
    ...strings([event.app_user_id, event.original_app_user_id]),
    ...strings(event.aliases),
  ]);
  if (!userId) return done('ignored');

  const until = time(event.expiration_at_ms);
  if (EXTENDING.has(event.type)) {
    if (!until) return { status: 400, body: { error: 'bad_request' } };
    await deps.record(userId, 'extend', until, time(event.purchased_at_ms));
    return done('extended');
  }
  if (event.type === 'EXPIRATION') {
    await deps.record(userId, 'expire', until ?? new Date(), null);
    return done('expired');
  }
  // TEST, CANCELLATION (runs to its end), BILLING_ISSUE, and the rest change nothing.
  return done('ignored');
};
