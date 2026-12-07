// J1 «Коли з'являється» (docs/06-interactions/J-system.md): why the paywall opened. The value goes
// into `paywall_viewed` and `paywall_closed` as `trigger`.
export const PAYWALL_TRIGGERS = [
  'onboarding',
  'first_cooking',
  'cooking_limit',
  'ai_feature',
  'book_limit',
  'shopping_limit',
  'settings',
] as const;
export type PaywallTrigger = (typeof PAYWALL_TRIGGERS)[number];

// Shown once each, and only to someone without a subscription.
export const ONE_TIME_TRIGGERS = ['onboarding', 'first_cooking'] as const;
export type OneTimeTrigger = (typeof ONE_TIME_TRIGGERS)[number];

export const isPaywallTrigger = (value: unknown): value is PaywallTrigger =>
  typeof value === 'string' && (PAYWALL_TRIGGERS as readonly string[]).includes(value);

export const isOneTimeTrigger = (trigger: PaywallTrigger): trigger is OneTimeTrigger =>
  (ONE_TIME_TRIGGERS as readonly string[]).includes(trigger);

// A subscription is active until `activeUntil`; `null` means none was ever bought.
export const isSubscribed = (activeUntil: number | null, now: number): boolean =>
  activeUntil !== null && activeUntil > now;
