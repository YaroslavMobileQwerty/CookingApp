import type { Discount, PlanId, PlanOffer } from '~/domain/subscription/plans';

// What the app needs from the purchases SDK (RevenueCat, docs/02-architecture.md, «Покупки»).
// One implementation per source: the RevenueCat SDK (`revenueCat.ts`) and the stand-in
// (`mock.ts`) for development builds without a key.

// `cancelled`: the person closed the store's sheet. `offline`: the store was not reached.
// `not_allowed`: purchases are off on this device (parental controls). `unavailable`: no purchases
// in this build. `store_error`: anything else the store reported.
export type PurchaseFailure =
  'cancelled' | 'offline' | 'not_allowed' | 'unavailable' | 'store_error';

export class PurchaseError extends Error {
  readonly code: PurchaseFailure;

  constructor(code: PurchaseFailure) {
    super(`Purchase failed: ${code}`);
    this.name = 'PurchaseError';
    this.code = code;
  }
}

export interface Entitlement {
  // When the subscription ends (ms), null when there is none.
  activeUntil: number | null;
  // When it was first paid for, when the store says.
  firstPaidAt?: number;
}

export interface PurchaseResult extends Entitlement {
  // The discount the purchase was made with; null at the regular price.
  offerType: Discount | null;
}

export interface PurchasesBackend {
  // `introPrice` only while the store lets this account take it; `winbackPrice` when the store has
  // a win-back offer for this account.
  offers: () => Promise<PlanOffer[]>;
  // `discount`: 'winback' buys with the win-back offer; otherwise the store applies the
  // introductory price itself when the account may still take it.
  purchase: (plan: PlanId, discount: Discount | null) => Promise<PurchaseResult>;
  restore: () => Promise<Entitlement>;
  // The store's current answer, or null when this backend cannot know (the stand-in).
  current: () => Promise<Entitlement | null>;
  // When the last subscription ended or ends (ms); null when there was none or this backend cannot
  // know. The win-back rule counts from it.
  lastActiveUntil: () => Promise<number | null>;
  // RevenueCat app user id = the Supabase user id, so the webhook can name the user.
  identify: (userId: string) => Promise<void>;
}
