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
}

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
  isIntro: boolean;
}

const percentOff = (regular: number, charged: number): number =>
  regular > 0 && charged < regular ? Math.round((1 - charged / regular) * 100) : 0;

const round2 = (value: number): number => Math.round(value * 100) / 100;

export const planCards = (offers: readonly PlanOffer[]): PlanCard[] => {
  const weekly = offers.find(offer => offer.plan === 'weekly');
  return PLANS.flatMap((plan): PlanCard[] => {
    const offer = offers.find(item => item.plan === plan);
    if (!offer) return [];
    if (plan === 'weekly') {
      const charged = offer.introPrice ?? offer.price;
      return [
        {
          plan,
          regular: offer.price,
          charged,
          percentOff: percentOff(offer.price, charged),
          isIntro: offer.introPrice !== undefined,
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
        isIntro: false,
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
