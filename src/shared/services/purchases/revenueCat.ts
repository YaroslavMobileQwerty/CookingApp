import { Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  INTRO_ELIGIBILITY_STATUS,
  type MakePurchaseResult,
  PACKAGE_TYPE,
  PURCHASES_ERROR_CODE,
  type PurchasesPackage,
  type PurchasesWinBackOffer,
  type SubscriptionOption,
} from 'react-native-purchases';

import type { Discount, PlanId, PlanOffer } from '~/domain/subscription/plans';

import {
  type Entitlement,
  PurchaseError,
  type PurchaseFailure,
  type PurchasesBackend,
} from './backend';

// The RevenueCat SDK behind `PurchasesBackend` (docs/02-architecture.md, «Покупки»): the offering
// `default` with the weekly and annual packages, and the access `cookingapp_pro`. The RevenueCat
// app user id is the Supabase user id, so the webhook can name the user.

export const ENTITLEMENT_ID = 'cookingapp_pro';
export const OFFERING_ID = 'default';
// Google Play: the win-back offer on the base plan carries this tag (and `rc-ignore-offer`, so
// RevenueCat never picks it as the default option).
export const WINBACK_TAG = 'winback';

const PACKAGE_OF_PLAN: Record<PlanId, PACKAGE_TYPE> = {
  weekly: PACKAGE_TYPE.WEEKLY,
  annual: PACKAGE_TYPE.ANNUAL,
};

const failureOf = (error: unknown): PurchaseFailure => {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
  const userCancelled =
    error && typeof error === 'object' && 'userCancelled' in error && error.userCancelled === true;
  if (userCancelled || code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return 'cancelled';
  if (
    code === PURCHASES_ERROR_CODE.NETWORK_ERROR ||
    code === PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR
  ) {
    return 'offline';
  }
  if (code === PURCHASES_ERROR_CODE.PURCHASE_NOT_ALLOWED_ERROR) return 'not_allowed';
  return 'store_error';
};

const asPurchaseError = async <T>(work: () => Promise<T>): Promise<T> => {
  try {
    return await work();
  } catch (error) {
    throw error instanceof PurchaseError ? error : new PurchaseError(failureOf(error));
  }
};

// A running subscription without an end (never for these plans) counts as running for good.
const entitlementOf = (info: CustomerInfo): Entitlement => {
  const active = info.entitlements.active[ENTITLEMENT_ID];
  if (!active) return { activeUntil: null };
  return {
    activeUntil: active.expirationDateMillis ?? Number.MAX_SAFE_INTEGER,
    firstPaidAt: active.originalPurchaseDateMillis,
  };
};

const MICROS = 1_000_000;

// Android: the base plan's win-back offer, when Google Play returns it for this account.
const winBackOption = (item: PurchasesPackage): SubscriptionOption | undefined =>
  item.product.subscriptionOptions?.find(option => option.tags.includes(WINBACK_TAG));

// iOS 18+: the win-back offers the App Store has for this account (none elsewhere, or on error).
const winBackOffer = async (item: PurchasesPackage): Promise<PurchasesWinBackOffer | undefined> => {
  if (Platform.OS !== 'ios') return undefined;
  try {
    return (await Purchases.getEligibleWinBackOffersForPackage(item))?.[0];
  } catch {
    return undefined;
  }
};

// The first-period price of the win-back offer, when there is one and it is a discount.
const winBackPrice = async (item: PurchasesPackage): Promise<number | undefined> => {
  const option = winBackOption(item);
  const price =
    option?.pricingPhases[0] !== undefined
      ? option.pricingPhases[0].price.amountMicros / MICROS
      : (await winBackOffer(item))?.price;
  return price !== undefined && price < item.product.price ? price : undefined;
};

// The introductory price, unless the store says this account already took it. Google Play returns
// it only to those who may take it; RevenueCat answers «unknown» there and in the Test Store.
const introPriceOf = async (item: PurchasesPackage): Promise<number | undefined> => {
  const intro = item.product.introPrice?.price;
  if (intro === undefined || intro >= item.product.price) return undefined;
  try {
    const id = item.product.identifier;
    const eligibility = await Purchases.checkTrialOrIntroductoryPriceEligibility([id]);
    const status = eligibility[id]?.status;
    return status === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE ||
      status === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS
      ? undefined
      : intro;
  } catch {
    return intro;
  }
};

const offerOf = async (plan: PlanId, item: PurchasesPackage): Promise<PlanOffer> => {
  const intro = await introPriceOf(item);
  const winback = plan === 'weekly' ? await winBackPrice(item) : undefined;
  return {
    plan,
    price: item.product.price,
    currency: item.product.currencyCode,
    ...(intro !== undefined ? { introPrice: intro } : {}),
    ...(winback !== undefined ? { winbackPrice: winback } : {}),
  };
};

// Buys with the win-back offer when asked and the store still has it; the regular way otherwise.
const buy = async (
  item: PurchasesPackage,
  discount: Discount | null,
): Promise<{ result: MakePurchaseResult; isWinBack: boolean }> => {
  if (discount === 'winback') {
    const option = winBackOption(item);
    if (option)
      return { result: await Purchases.purchaseSubscriptionOption(option), isWinBack: true };
    const offer = await winBackOffer(item);
    if (offer) {
      return {
        result: await Purchases.purchasePackageWithWinBackOffer(item, offer),
        isWinBack: true,
      };
    }
  }
  return { result: await Purchases.purchasePackage(item), isWinBack: false };
};

// `apiKey`: the store's public key, or the Test Store's in a development build.
export const createRevenueCatBackend = (apiKey: string): PurchasesBackend => {
  let isConfigured = false;
  const configure = () => {
    if (isConfigured) return;
    Purchases.configure({ apiKey });
    isConfigured = true;
  };

  const packages = async (): Promise<Map<PlanId, PurchasesPackage>> => {
    configure();
    const offerings = await Purchases.getOfferings();
    const offering = offerings.all[OFFERING_ID] ?? offerings.current;
    const found = new Map<PlanId, PurchasesPackage>();
    (Object.keys(PACKAGE_OF_PLAN) as PlanId[]).forEach(plan => {
      const item = offering?.availablePackages.find(p => p.packageType === PACKAGE_OF_PLAN[plan]);
      if (item) found.set(plan, item);
    });
    if (found.size === 0) throw new PurchaseError('unavailable');
    return found;
  };

  return {
    offers: () =>
      asPurchaseError(async () =>
        Promise.all([...(await packages()).entries()].map(([plan, item]) => offerOf(plan, item))),
      ),
    purchase: (plan, discount) =>
      asPurchaseError(async () => {
        const item = (await packages()).get(plan);
        if (!item) throw new PurchaseError('unavailable');
        const { result, isWinBack } = await buy(item, discount);
        const { customerInfo } = result;
        const periodType = customerInfo.entitlements.active[ENTITLEMENT_ID]?.periodType;
        const offerType: Discount | null = isWinBack
          ? 'winback'
          : periodType === 'INTRO'
            ? 'intro'
            : null;
        return { ...entitlementOf(customerInfo), offerType };
      }),
    restore: () =>
      asPurchaseError(async () => {
        configure();
        return entitlementOf(await Purchases.restorePurchases());
      }),
    current: async () => {
      configure();
      return entitlementOf(await Purchases.getCustomerInfo());
    },
    lastActiveUntil: async () => {
      configure();
      const info = await Purchases.getCustomerInfo();
      return info.entitlements.all[ENTITLEMENT_ID]?.expirationDateMillis ?? null;
    },
    identify: async userId => {
      configure();
      await Purchases.logIn(userId);
    },
  };
};

// The key a build uses: the Test Store in development (no store products needed), the store's
// own key in a release build. Undefined when the build has none.
export const revenueCatKey = (
  appEnv: 'development' | 'production',
  keys: { ios?: string; android?: string; testStore?: string } | undefined,
): string | undefined => {
  const storeKey = Platform.OS === 'ios' ? keys?.ios : keys?.android;
  return appEnv === 'development' ? (keys?.testStore ?? storeKey) : storeKey;
};
