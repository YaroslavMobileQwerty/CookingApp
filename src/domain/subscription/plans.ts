// J1 · Пейвол (docs/06-interactions/J-system.md): two plans and the prices on their cards. The
// prices come from the store through RevenueCat; every figure on a card is derived from them, so
// a regional price or a changed discount needs no app update.

export const PLANS = ['weekly', 'annual'] as const;
export type PlanId = (typeof PLANS)[number];

export const WEEKS_IN_YEAR = 52;

export interface PlanOffer {
  plan: PlanId;
  // What one period costs, in `currency`.
  price: number;
  currency: string;
  // The first-period price when this account may still take the introductory offer.
  introPrice?: number;
  // The first-period price of the store's win-back offer, when the store has one for this account.
  // Whether the account may take it is `canWinBack`.
  winbackPrice?: number;
}

// The two discounts on the weekly plan (decision of 08.12.2026): the introductory one on the first
// payment, and the win-back one for those who come back.
export type Discount = 'intro' | 'winback';

// Win-back: at least 30 days after the subscription ended, at most twice per account.
export const WINBACK_WAIT_DAYS = 30;
export const WINBACK_MAX = 2;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface WinBackHistory {
  // When the last subscription ended or ends; null when the account never subscribed.
  activeUntil: number | null;
  // Win-back discounts already taken.
  used: number;
}

export const canWinBack = ({ activeUntil, used }: WinBackHistory, now: number): boolean =>
  activeUntil !== null && activeUntil + WINBACK_WAIT_DAYS * DAY_MS <= now && used < WINBACK_MAX;

// What a card shows: the price crossed out above the price that will be charged.
export interface PlanCard {
  plan: PlanId;
  regular: number;
  charged: number;
  // Off the regular price, in whole percent; 0 when there is no saving to show.
  percentOff: number;
  // Annual only: what a week costs on it, and what it costs on the weekly plan.
  perWeek?: number;
  weeklyPrice?: number;
  // The discount behind `charged`; null at the regular price.
  discount: Discount | null;
}

const percentOff = (regular: number, charged: number): number =>
  regular > 0 && charged < regular ? Math.round((1 - charged / regular) * 100) : 0;

const round2 = (value: number): number => Math.round(value * 100) / 100;

// The weekly card takes the introductory price first; the win-back one only when that is gone and
// `isWinBackAllowed` (from `canWinBack`).
const weeklyDiscount = (
  offer: PlanOffer,
  isWinBackAllowed: boolean,
): { discount: Discount; price: number } | null => {
  if (offer.introPrice !== undefined) return { discount: 'intro', price: offer.introPrice };
  if (isWinBackAllowed && offer.winbackPrice !== undefined) {
    return { discount: 'winback', price: offer.winbackPrice };
  }
  return null;
};

export const planCards = (offers: readonly PlanOffer[], isWinBackAllowed = false): PlanCard[] => {
  const weekly = offers.find(offer => offer.plan === 'weekly');
  return PLANS.flatMap((plan): PlanCard[] => {
    const offer = offers.find(item => item.plan === plan);
    if (!offer) return [];
    if (plan === 'weekly') {
      const found = weeklyDiscount(offer, isWinBackAllowed);
      const charged = found?.price ?? offer.price;
      return [
        {
          plan,
          regular: offer.price,
          charged,
          percentOff: percentOff(offer.price, charged),
          discount: found?.discount ?? null,
        },
      ];
    }
    // The annual plan is compared with 52 weeks of the weekly one, in the same currency only.
    const sameCurrency = weekly && weekly.currency === offer.currency ? weekly : undefined;
    const regular = sameCurrency ? round2(sameCurrency.price * WEEKS_IN_YEAR) : offer.price;
    return [
      {
        plan,
        regular,
        charged: offer.price,
        percentOff: percentOff(regular, offer.price),
        perWeek: round2(offer.price / WEEKS_IN_YEAR),
        ...(sameCurrency ? { weeklyPrice: sameCurrency.price } : {}),
        discount: null,
      },
    ];
  });
};

// Money in the reader's language, e.g. «$0.99», «0,99 $», «R$ 0,99».
export const formatPrice = (amount: number, currency: string, locale: string): string => {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
};
