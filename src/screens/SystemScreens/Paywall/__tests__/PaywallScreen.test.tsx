import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { PaywallScreen } from '~/screens/SystemScreens/Paywall';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { setPurchasesBackend } from '~/shared/services/purchases';
import { PurchaseError, type PurchasesBackend } from '~/shared/services/purchases/backend';
import { MOCK_OFFERS } from '~/shared/services/purchases/mock';
import { usePaywallGateStore } from '~/shared/store/paywallGate';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useSubscriptionStore } from '~/shared/store/subscription';
import { useToastStore } from '~/shared/store/toast';

const mockRouter = { push: jest.fn(), back: jest.fn() };
let mockParams: { trigger?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (effect: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(effect, [effect]);
  },
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));
jest.mock('~/shared/api/subscriptionOffers', () => ({
  countWinBacks: jest.fn(async () => 0),
  recordWinBack: jest.fn(async () => undefined),
}));

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const backend = (overrides: Partial<PurchasesBackend> = {}): PurchasesBackend => ({
  offers: jest.fn().mockResolvedValue(MOCK_OFFERS),
  purchase: jest
    .fn()
    .mockResolvedValue({ activeUntil: Date.now() + WEEK_MS, firstPaidAt: 1, offerType: 'intro' }),
  restore: jest.fn().mockResolvedValue({ activeUntil: null }),
  current: jest.fn().mockResolvedValue(null),
  lastActiveUntil: jest.fn().mockResolvedValue(null),
  identify: jest.fn().mockResolvedValue(undefined),
  ...overrides,
});

const renderScreen = async () => {
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <PaywallScreen />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(screen.queryByTestId('paywall-loading')).toBeNull());
};

describe('PaywallScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  afterEach(flushDelayedWrites);

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { trigger: 'book_limit' };
    useSubscriptionStore.setState({ activeUntil: null, firstPaidAt: null });
    usePaywallGateStore.setState({ request: null });
    useToastStore.getState().hide();
    setPurchasesBackend(backend());
  });

  afterAll(() => setPurchasesBackend(null));

  it('J1 · marks the first week in pen, shows the year in a row and counts the view', async () => {
    await renderScreen();

    expect(track).toHaveBeenCalledWith('paywall_viewed', { trigger: 'book_limit' });
    expect(screen.getByText('2,99 USD')).toBeTruthy();
    expect(screen.getByText('0,99 USD')).toBeTruthy();
    expect(screen.getByText('за перший тиждень!')).toBeTruthy();
    expect(screen.getByText('далі 2,99 USD щотижня')).toBeTruthy();
    expect(screen.getByText('39,99 USD')).toBeTruthy();
    expect(screen.getByText('вигідніше на 74%')).toBeTruthy();
    // A year of weekly payments, 52 × 2.99, struck out above the annual price.
    expect(screen.getByTestId('paywall-plan-annual-regular')).toHaveTextContent('155,48 USD');
    expect(screen.queryByText('найкраща ціна')).toBeNull();
  });

  it('J1 · without a weekly plan in the same currency the year has nothing struck out', async () => {
    setPurchasesBackend(
      backend({
        offers: jest.fn().mockResolvedValue([
          { plan: 'weekly', price: 4.99, currency: 'EUR' },
          { plan: 'annual', price: 39.99, currency: 'USD' },
        ]),
      }),
    );
    await renderScreen();

    expect(screen.getByText('39,99 USD')).toBeTruthy();
    expect(screen.queryByTestId('paywall-plan-annual-regular')).toBeNull();
  });

  it('J1 · the week is chosen on open', async () => {
    await renderScreen();

    expect(screen.getByText('Продовжити · 0,99 USD')).toBeTruthy();
    expect(screen.getByTestId('paywall-plan-weekly').props.accessibilityState).toMatchObject({
      checked: true,
    });
  });

  it('J1 · without an introductory price the week is a plain row', async () => {
    setPurchasesBackend(
      backend({
        offers: jest
          .fn()
          .mockResolvedValue(MOCK_OFFERS.map(({ introPrice: _intro, ...offer }) => offer)),
      }),
    );
    await renderScreen();

    expect(screen.queryByText('за перший тиждень!')).toBeNull();
    expect(screen.getByText('на тиждень')).toBeTruthy();
    expect(screen.getByText('Продовжити · 2,99 USD')).toBeTruthy();
  });

  it('J1 · a plan card selects the plan and the button shows its price', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('paywall-plan-annual'));

    expect(track).toHaveBeenCalledWith('paywall_plan_selected', { plan: 'annual' });
    expect(screen.getByText('Продовжити · 39,99 USD')).toBeTruthy();
  });

  it('J1 · «Продовжити» buys, closes and runs the interrupted action', async () => {
    const resume = jest.fn();
    usePaywallGateStore.getState().open('book_limit', resume);
    await renderScreen();
    await fireEvent.press(screen.getByTestId('paywall-plan-weekly'));

    await fireEvent.press(screen.getByTestId('paywall-continue'));

    expect(track).toHaveBeenCalledWith('purchase_started', { plan: 'weekly' });
    expect(track).toHaveBeenCalledWith('purchase_succeeded', {
      plan: 'weekly',
      offer_type: 'intro',
    });
    expect(useSubscriptionStore.getState().activeUntil).toBeGreaterThan(Date.now());
    expect(mockRouter.back).toHaveBeenCalled();
    expect(resume).toHaveBeenCalled();
  });

  it('J1 · a returning account sees the win-back week and buys with it', async () => {
    const purchase = jest
      .fn()
      .mockResolvedValue({ activeUntil: Date.now() + WEEK_MS, offerType: 'winback' });
    setPurchasesBackend(
      backend({
        offers: jest.fn().mockResolvedValue([
          { plan: 'weekly', price: 4.99, currency: 'USD', winbackPrice: 0.99 },
          { plan: 'annual', price: 39.99, currency: 'USD' },
        ]),
        lastActiveUntil: jest.fn().mockResolvedValue(Date.now() - 40 * 24 * 60 * 60 * 1000),
        purchase,
      }),
    );
    await renderScreen();

    expect(screen.getByText('з поверненням!')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('paywall-continue'));

    expect(purchase).toHaveBeenCalledWith('weekly', 'winback');
    expect(track).toHaveBeenCalledWith('purchase_succeeded', {
      plan: 'weekly',
      offer_type: 'winback',
    });
  });

  it('J1 · a closed store sheet keeps the screen; a failure shows a toast', async () => {
    const purchase = jest
      .fn()
      .mockRejectedValueOnce(new PurchaseError('cancelled'))
      .mockRejectedValueOnce(new PurchaseError('offline'));
    setPurchasesBackend(backend({ purchase }));
    await renderScreen();

    await fireEvent.press(screen.getByTestId('paywall-continue'));
    expect(track).toHaveBeenCalledWith('purchase_cancelled', { plan: 'weekly' });
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(useToastStore.getState().message).toBeNull();

    await fireEvent.press(screen.getByTestId('paywall-continue'));
    expect(track).toHaveBeenCalledWith('purchase_failed', {
      plan: 'weekly',
      error_code: 'offline',
    });
    expect(useToastStore.getState().message).toBe(
      "Немає мережі. Спробуй ще раз, коли вона з'явиться",
    );
  });

  it('J1 · «×» closes without the interrupted action', async () => {
    const resume = jest.fn();
    usePaywallGateStore.getState().open('book_limit', resume);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('paywall-close'));

    expect(track).toHaveBeenCalledWith('paywall_closed', { trigger: 'book_limit' });
    expect(mockRouter.back).toHaveBeenCalled();
    expect(resume).not.toHaveBeenCalled();
    expect(usePaywallGateStore.getState().request).toBeNull();
  });

  it('J1 · «Відновити покупки» reports the result with a toast', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('paywall-restore'));

    expect(track).toHaveBeenCalledWith('purchase_restore_tapped', { restored: false });
    expect(useToastStore.getState().message).toBe('Активних покупок не знайдено');
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('J1 · prices that did not load show the error with «Спробувати ще»', async () => {
    const offers = jest
      .fn()
      .mockRejectedValueOnce(new PurchaseError('offline'))
      .mockResolvedValue(MOCK_OFFERS);
    setPurchasesBackend(backend({ offers }));
    await renderScreen();

    expect(screen.getByTestId('paywall-error')).toBeTruthy();
    expect(track).toHaveBeenCalledWith('error_shown', {
      screen: 'J1',
      error_code: 'offers_failed',
    });
    expect(screen.getByTestId('paywall-continue')).toBeDisabled();
  });
});
