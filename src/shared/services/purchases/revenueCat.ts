import { Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  PACKAGE_TYPE,
  PURCHASES_ERROR_CODE,
  type PurchasesPackage,
} from 'react-native-purchases';

import type { PlanId, PlanOffer } from '~/domain/subscription/plans';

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

const offerOf = (plan: PlanId, item: PurchasesPackage): PlanOffer => {
  const intro = item.product.introPrice?.price;
  return {
    plan,
    price: item.product.price,
    currency: item.product.currencyCode,
    ...(intro !== undefined && intro < item.product.price ? { introPrice: intro } : {}),
  };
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
        [...(await packages()).entries()].map(([plan, item]) => offerOf(plan, item)),
      ),
    purchase: plan =>
      asPurchaseError(async () => {
        const item = (await packages()).get(plan);
        if (!item) throw new PurchaseError('unavailable');
        const { customerInfo } = await Purchases.purchasePackage(item);
        const entitlement = entitlementOf(customerInfo);
        const periodType = customerInfo.entitlements.active[ENTITLEMENT_ID]?.periodType;
        return { ...entitlement, isIntroOffer: periodType === 'INTRO' };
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
