import Purchases from 'react-native-purchases';

import { PurchaseError } from '~/shared/services/purchases/backend';
import { createRevenueCatBackend, revenueCatKey } from '~/shared/services/purchases/revenueCat';

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    configure: jest.fn(),
    getOfferings: jest.fn(),
    purchasePackage: jest.fn(),
    restorePurchases: jest.fn(),
    getCustomerInfo: jest.fn(),
    logIn: jest.fn(async () => ({})),
  },
  PACKAGE_TYPE: { WEEKLY: 'WEEKLY', ANNUAL: 'ANNUAL' },
  PURCHASES_ERROR_CODE: {
    PURCHASE_CANCELLED_ERROR: '1',
    PURCHASE_NOT_ALLOWED_ERROR: '3',
    NETWORK_ERROR: '10',
    OFFLINE_CONNECTION_ERROR: '35',
  },
}));

const sdk = jest.mocked(Purchases);

const pkg = (packageType: string, price: number, intro?: number) => ({
  packageType,
  product: {
    price,
    currencyCode: 'UAH',
    introPrice: intro === undefined ? null : { price: intro },
  },
});

const offerings = {
  all: { default: { availablePackages: [pkg('WEEKLY', 199, 49), pkg('ANNUAL', 1499)] } },
  current: null,
};

const customer = (active?: { expires: number; since: number; period?: string }) => ({
  entitlements: {
    active: active
      ? {
          cookingapp_pro: {
            expirationDateMillis: active.expires,
            originalPurchaseDateMillis: active.since,
            periodType: active.period ?? 'NORMAL',
          },
        }
      : {},
  },
});

beforeEach(() => {
  jest.clearAllMocks();
  sdk.getOfferings.mockResolvedValue(offerings as never);
});

describe('RevenueCat backend', () => {
  it('reads the weekly and annual packages of the default offering', async () => {
    const backend = createRevenueCatBackend('test_key');

    await expect(backend.offers()).resolves.toEqual([
      { plan: 'weekly', price: 199, currency: 'UAH', introPrice: 49 },
      { plan: 'annual', price: 1499, currency: 'UAH' },
    ]);
    expect(sdk.configure).toHaveBeenCalledWith({ apiKey: 'test_key' });
  });

  it('buys a plan and reads the access from the answer', async () => {
    sdk.purchasePackage.mockResolvedValue({
      customerInfo: customer({ expires: 2000, since: 1000, period: 'INTRO' }),
    } as never);
    const backend = createRevenueCatBackend('test_key');

    await expect(backend.purchase('weekly')).resolves.toEqual({
      activeUntil: 2000,
      firstPaidAt: 1000,
      isIntroOffer: true,
    });
    expect(sdk.purchasePackage).toHaveBeenCalledWith(offerings.all.default.availablePackages[0]);
  });

  it('turns store errors into the app failures', async () => {
    const backend = createRevenueCatBackend('test_key');
    const cases: [object, string][] = [
      [{ code: '1', userCancelled: true }, 'cancelled'],
      [{ code: '35' }, 'offline'],
      [{ code: '3' }, 'not_allowed'],
      [{ code: '99' }, 'store_error'],
    ];
    for (const [error, code] of cases) {
      sdk.purchasePackage.mockRejectedValueOnce(error);
      await expect(backend.purchase('annual')).rejects.toEqual(new PurchaseError(code as never));
    }
  });

  it('restores, reads the current access and names the user', async () => {
    sdk.restorePurchases.mockResolvedValue(customer({ expires: 5000, since: 100 }) as never);
    sdk.getCustomerInfo.mockResolvedValue(customer() as never);
    const backend = createRevenueCatBackend('test_key');

    await expect(backend.restore()).resolves.toEqual({ activeUntil: 5000, firstPaidAt: 100 });
    await expect(backend.current()).resolves.toEqual({ activeUntil: null });
    await backend.identify('user-1');
    expect(sdk.logIn).toHaveBeenCalledWith('user-1');
    expect(sdk.configure).toHaveBeenCalledTimes(1);
  });

  it('has no offers when the offering is empty', async () => {
    sdk.getOfferings.mockResolvedValue({ all: {}, current: null } as never);
    await expect(createRevenueCatBackend('k').offers()).rejects.toEqual(
      new PurchaseError('unavailable'),
    );
  });
});

describe('which key a build uses', () => {
  const keys = { ios: 'appl_x', android: 'goog_x', testStore: 'test_x' };

  it('takes the Test Store in development and the store key in a release build', () => {
    expect(revenueCatKey('development', keys)).toBe('test_x');
    expect(revenueCatKey('production', keys)).toBe('appl_x');
    expect(revenueCatKey('production', undefined)).toBeUndefined();
  });
});
