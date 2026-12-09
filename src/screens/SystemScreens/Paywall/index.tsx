import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import {
  formatPrice,
  type PlanCard as PlanCardData,
  planCards,
  type PlanId,
} from '~/domain/subscription/plans';
import { isPaywallTrigger, type PaywallTrigger } from '~/domain/subscription/triggers';
import { usePlanOffers } from '~/shared/api/queries/planOffers';
import { track } from '~/shared/services/analytics';
import { buyPlan, PurchaseError, restorePurchases } from '~/shared/services/purchases';
import { usePaywallGateStore } from '~/shared/store/paywallGate';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';

import { PlanCard } from './sections/PlanCard';
import { PenMark } from './sections/PlanCard/PenMark';
import styles from './styles';

const SCREEN = 'J1';
const LOAD_FAILED = 'offers_failed';

// J1 «Що дає підписка», one line per row of the table, each ticked in pen on a ruled line.
const BENEFITS = ['cooking', 'ai', 'book', 'shopping'] as const;

// The plan chosen when J1 opens, and the one shown as the highlighted offer
// (docs/06-interactions/J-system.md, decision of 07.12.2026).
const DEFAULT_PLAN: PlanId = 'weekly';

// Outside render: the restore needs the time it happened at.
const nowMs = () => Date.now();

const errorCode = (error: unknown): string =>
  error instanceof PurchaseError ? error.code : 'store_error';

// J1 · Пейвол (docs/06-interactions/J-system.md), approved variant «М · було і стало» on notebook
// paper: what the subscription gives, two plans with the store's prices, «Продовжити», «Відновити покупки». Always closes; a purchase or a restore closes
// it and runs the action a limit interrupted (`usePaywallGateStore`).
export const PaywallScreen = () => {
  const { t, i18n } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const params = useLocalSearchParams<{ trigger?: string }>();
  const gateTrigger = usePaywallGateStore(state => state.request?.trigger);
  const trigger: PaywallTrigger = isPaywallTrigger(params.trigger)
    ? params.trigger
    : (gateTrigger ?? 'settings');
  const offers = usePlanOffers();
  const showToast = useToastStore(state => state.show);
  const [selected, setSelected] = useState<PlanId>(DEFAULT_PLAN);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const hasLeft = useRef(false);

  useEffect(() => {
    track('paywall_viewed', { trigger });
    // Shown once per opening, whatever the trigger becomes while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cards = offers.data ? planCards(offers.data.offers, offers.data.isWinBackAllowed) : [];
  const currency = (plan: PlanId) =>
    offers.data?.offers.find(offer => offer.plan === plan)?.currency ?? 'USD';
  const money = (amount: number, plan: PlanId) =>
    formatPrice(amount, currency(plan), i18n.language);
  const chosen = cards.find(card => card.plan === selected) ?? cards[0];

  useEffect(() => {
    if (offers.isError) track('error_shown', { screen: SCREEN, error_code: LOAD_FAILED });
  }, [offers.isError]);

  // Leaving after a purchase or a restore: the interrupted action goes on.
  const leaveUnlocked = () => {
    hasLeft.current = true;
    const resume = usePaywallGateStore.getState().take();
    router.back();
    resume?.();
  };

  const handleClose = useCallback(() => {
    if (hasLeft.current) return;
    hasLeft.current = true;
    usePaywallGateStore.getState().drop();
    track('paywall_closed', { trigger });
    router.back();
  }, [router, trigger]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        handleClose();
        return true;
      });
      return () => subscription.remove();
    }, [handleClose]),
  );

  const selectPlan = (plan: PlanId) => {
    setSelected(plan);
    track('paywall_plan_selected', { plan });
  };

  const purchase = async () => {
    if (!chosen || busy) return;
    const plan = chosen.plan;
    track('purchase_started', { plan });
    setBusy('buy');
    try {
      const result = await buyPlan(plan, chosen.discount);
      track('purchase_succeeded', { plan, offer_type: result.offerType ?? 'none' });
      leaveUnlocked();
    } catch (error) {
      const code = errorCode(error);
      setBusy(null);
      if (code === 'cancelled') {
        track('purchase_cancelled', { plan });
        return;
      }
      track('purchase_failed', { plan, error_code: code });
      showToast(
        t(
          code === 'offline'
            ? 'paywall.failed.offline'
            : code === 'not_allowed'
              ? 'paywall.failed.notAllowed'
              : 'paywall.failed.other',
        ),
      );
    }
  };

  const restore = async () => {
    if (busy) return;
    setBusy('restore');
    try {
      const restored = await restorePurchases(nowMs());
      track('purchase_restore_tapped', { restored });
      showToast(t(restored ? 'paywall.restored' : 'paywall.notRestored'));
      if (restored) leaveUnlocked();
      else setBusy(null);
    } catch {
      track('purchase_restore_tapped', { restored: false });
      showToast(t('paywall.restoreFailed'));
      setBusy(null);
    }
  };

  const openLegal = (doc: 'terms' | 'privacy') => {
    track('legal_link_opened', { doc });
    // The in-app browser and the documents' addresses come with the legal pages (phase 6).
  };

  // Variant «М · було і стало»: a discounted week (introductory or win-back) is marked in pen;
  // without a discount (a store that returns none, as the RevenueCat test store) it is a plain row.
  const cardProps = (card: PlanCardData) =>
    card.plan === 'weekly'
      ? card.discount
        ? {
            title: t('paywall.plans.weekly'),
            price: money(card.charged, 'weekly'),
            regularPrice: card.charged < card.regular ? money(card.regular, 'weekly') : undefined,
            offerNote: t(
              card.discount === 'winback' ? 'paywall.winBackNote' : 'paywall.firstWeekNote',
            ),
            caption: t('paywall.weeklyThen', { price: money(card.regular, 'weekly') }),
          }
        : {
            title: t('paywall.plans.weekly'),
            price: money(card.charged, 'weekly'),
            priceNote: t('paywall.perWeek'),
          }
      : {
          title: t('paywall.plans.annual'),
          price: money(card.charged, 'annual'),
          // A year at the weekly price, struck out: only when the weekly plan came in the same
          // currency and costs more over a year.
          regularPrice: card.regular > card.charged ? money(card.regular, 'annual') : undefined,
          priceNote: t('paywall.perYear'),
          badge:
            card.percentOff > 0
              ? t('paywall.annualBadge', { percent: card.percentOff })
              : undefined,
        };

  const renderPlans = () => {
    if (offers.isPending) {
      return (
        <View style={styles.plans} testID="paywall-loading">
          <Skeleton height={theme.metrics.listItem} />
          <Skeleton height={theme.metrics.listItem} />
        </View>
      );
    }
    if (offers.isError || cards.length === 0) {
      return (
        <ErrorState
          icon="cart"
          title={t('paywall.loadFailed')}
          message={t('paywall.loadFailedHint')}
          onRetry={() => {
            track('retry_tapped', { screen: SCREEN, error_code: LOAD_FAILED });
            void offers.refetch();
          }}
          isRetrying={offers.isFetching}
          testID="paywall-error"
        />
      );
    }
    return (
      <View style={styles.plans} accessibilityRole="radiogroup">
        {cards.map(card => (
          <PlanCard
            key={card.plan}
            {...cardProps(card)}
            isSelected={card.plan === chosen?.plan}
            onSelect={() => selectPlan(card.plan)}
            testID={`paywall-plan-${card.plan}`}
          />
        ))}
      </View>
    );
  };

  return (
    <Screen lined hasTopInset hasBottomInset testID="screen-J1">
      <View style={styles.header}>
        <IconButton
          icon="close"
          accessibilityLabel={t('common.a11y.close')}
          onPress={handleClose}
          testID="paywall-close"
        />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <StyledText variant="titleXl" accent accessibilityRole="header">
          {t('paywall.title')}
        </StyledText>
        <View style={styles.benefits}>
          {BENEFITS.map(benefit => (
            <View key={benefit} style={styles.benefit}>
              <View style={styles.tick}>
                <PenMark kind="tick" />
              </View>
              <View style={styles.benefitText}>
                <StyledText variant="body">{t(`paywall.benefits.${benefit}`)}</StyledText>
              </View>
            </View>
          ))}
        </View>
        {renderPlans()}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={
            chosen
              ? t('paywall.continue', { price: money(chosen.charged, chosen.plan) })
              : t('paywall.continuePlain')
          }
          onPress={() => void purchase()}
          isDisabled={!chosen || busy === 'restore'}
          isLoading={busy === 'buy'}
          testID="paywall-continue"
        />
        <Button
          label={t('paywall.restore')}
          variant="ghost"
          onPress={() => void restore()}
          isDisabled={busy === 'buy'}
          isLoading={busy === 'restore'}
          testID="paywall-restore"
        />
        <StyledText variant="micro" secondary isCentered>
          {t('paywall.renewal')}
          <StyledText
            variant="micro"
            accent
            accessibilityRole="link"
            onPress={() => openLegal('terms')}
            testID="paywall-terms"
          >
            {t('paywall.terms')}
          </StyledText>
          {t('paywall.legalJoin')}
          <StyledText
            variant="micro"
            accent
            accessibilityRole="link"
            onPress={() => openLegal('privacy')}
            testID="paywall-privacy"
          >
            {t('paywall.privacy')}
          </StyledText>
        </StyledText>
      </View>
    </Screen>
  );
};
