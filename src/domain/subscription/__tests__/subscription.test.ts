import type { CookingSession, StepState } from '~/domain/cooking/types';
import type { ShoppingItem } from '~/domain/shopping/types';
import {
  canAddToShopping,
  canGrowBook,
  canStartCooking,
  DEFAULT_PLAN_LIMITS,
  isCookingCounted,
  recipesInList,
} from '~/domain/subscription/limits';
import { canWinBack, formatPrice, planCards } from '~/domain/subscription/plans';
import { isOneTimeTrigger, isPaywallTrigger, isSubscribed } from '~/domain/subscription/triggers';

const session = (states: Partial<StepState>[]): CookingSession => {
  const steps = Object.fromEntries(
    states.map((state, index) => [`s${index}`, { recipeId: 'r1', status: 'todo', ...state }]),
  ) as Record<string, StepState>;
  return {
    id: 'c1',
    recipes: [{ recipeId: 'r1', servings: 2 }],
    startedAt: 0,
    order: Object.keys(steps),
    steps,
    timers: [],
    status: 'active',
  };
};

const item = (recipeId: string, checked = false): ShoppingItem => ({
  id: `i-${recipeId}`,
  name: 'x',
  amount: 1,
  unit: 'pcs',
  department: 'other',
  checked,
  sources: [{ recipeId, title: 't', amount: 1, unit: 'pcs' }],
  addedAt: 0,
});

describe('isCookingCounted', () => {
  it('does not count a session that only opened', () => {
    expect(isCookingCounted(session([{}, {}, {}, {}]))).toBe(false);
  });

  it('counts once a timer was started', () => {
    expect(isCookingCounted(session([{ status: 'running', endsAt: 10 }, {}, {}, {}]))).toBe(true);
  });

  it('counts once half of the steps are done or skipped', () => {
    expect(isCookingCounted(session([{ status: 'done' }, {}, {}, {}]))).toBe(false);
    expect(isCookingCounted(session([{ status: 'done' }, { status: 'skipped' }, {}, {}]))).toBe(
      true,
    );
  });
});

describe('free plan limits', () => {
  it('allows two cookings', () => {
    expect(canStartCooking(1, DEFAULT_PLAN_LIMITS)).toBe(true);
    expect(canStartCooking(2, DEFAULT_PLAN_LIMITS)).toBe(false);
  });

  it('allows ten recipes in the book', () => {
    expect(canGrowBook(9, DEFAULT_PLAN_LIMITS)).toBe(true);
    expect(canGrowBook(10, DEFAULT_PLAN_LIMITS)).toBe(false);
  });

  it('allows products of one recipe in the list; a recipe already there costs nothing', () => {
    expect(canAddToShopping([], ['a'], DEFAULT_PLAN_LIMITS)).toBe(true);
    expect(canAddToShopping([item('a')], ['a'], DEFAULT_PLAN_LIMITS)).toBe(true);
    expect(canAddToShopping([item('a')], ['b'], DEFAULT_PLAN_LIMITS)).toBe(false);
    expect(canAddToShopping([], ['a', 'b'], DEFAULT_PLAN_LIMITS)).toBe(false);
  });

  it('does not count bought rows', () => {
    expect(recipesInList([item('a', true), item('b')])).toEqual(new Set(['b']));
    expect(canAddToShopping([item('a', true)], ['b'], DEFAULT_PLAN_LIMITS)).toBe(true);
  });
});

describe('canWinBack', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const now = 100 * DAY;

  it('opens 30 days after the subscription ended', () => {
    expect(canWinBack({ activeUntil: now - 30 * DAY, used: 0 }, now)).toBe(true);
    expect(canWinBack({ activeUntil: now - 29 * DAY, used: 0 }, now)).toBe(false);
  });

  it('is closed while subscribed and for those who never subscribed', () => {
    expect(canWinBack({ activeUntil: now + DAY, used: 0 }, now)).toBe(false);
    expect(canWinBack({ activeUntil: null, used: 0 }, now)).toBe(false);
  });

  it('is given at most twice', () => {
    expect(canWinBack({ activeUntil: now - 60 * DAY, used: 1 }, now)).toBe(true);
    expect(canWinBack({ activeUntil: now - 60 * DAY, used: 2 }, now)).toBe(false);
  });
});

describe('planCards', () => {
  const offers = [
    { plan: 'weekly' as const, price: 4.99, currency: 'USD', introPrice: 0.99 },
    { plan: 'annual' as const, price: 39.99, currency: 'USD' },
  ];

  it('shows the first week at the intro price, 80 % off', () => {
    expect(planCards(offers)[0]).toEqual({
      plan: 'weekly',
      regular: 4.99,
      charged: 0.99,
      percentOff: 80,
      discount: 'intro',
    });
  });

  it('compares the annual plan with 52 weekly payments', () => {
    expect(planCards(offers)[1]).toEqual({
      plan: 'annual',
      regular: 259.48,
      charged: 39.99,
      percentOff: 85,
      perWeek: 0.77,
      weeklyPrice: 4.99,
      discount: null,
    });
  });

  it('shows the regular weekly price without the intro offer', () => {
    const [weekly] = planCards([{ plan: 'weekly', price: 4.99, currency: 'USD' }]);
    expect(weekly).toMatchObject({ charged: 4.99, percentOff: 0, discount: null });
  });

  it('shows the win-back price only when it is allowed', () => {
    const back = [{ plan: 'weekly' as const, price: 4.99, currency: 'USD', winbackPrice: 0.99 }];
    expect(planCards(back)[0]).toMatchObject({ charged: 4.99, discount: null });
    expect(planCards(back, true)[0]).toMatchObject({
      charged: 0.99,
      percentOff: 80,
      discount: 'winback',
    });
  });

  it('prefers the intro price to the win-back one', () => {
    const both = [{ ...offers[0]!, introPrice: 0.49, winbackPrice: 0.99 }];
    expect(planCards(both, true)[0]).toMatchObject({ charged: 0.49, discount: 'intro' });
  });

  it('does not compare prices in different currencies', () => {
    const [, annual] = planCards([
      { plan: 'weekly', price: 4.99, currency: 'USD' },
      { plan: 'annual', price: 199, currency: 'BRL' },
    ]);
    expect(annual).toMatchObject({ regular: 199, percentOff: 0 });
    expect(annual?.weeklyPrice).toBeUndefined();
  });

  it('formats money for the reader', () => {
    expect(formatPrice(0.99, 'USD', 'en')).toBe('$0.99');
  });
});

describe('triggers', () => {
  it('knows the J1 triggers and the one-time ones', () => {
    expect(isPaywallTrigger('ai_feature')).toBe(true);
    expect(isPaywallTrigger('whatever')).toBe(false);
    expect(isOneTimeTrigger('onboarding')).toBe(true);
    expect(isOneTimeTrigger('book_limit')).toBe(false);
  });

  it('treats a subscription as active until it ends', () => {
    expect(isSubscribed(null, 5)).toBe(false);
    expect(isSubscribed(10, 5)).toBe(true);
    expect(isSubscribed(10, 10)).toBe(false);
  });
});
