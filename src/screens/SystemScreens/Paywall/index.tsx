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
import { Icon } from '~/shared/ui/icons/Icon';
import type { IconName } from '~/shared/ui/icons/glyphs';

import { PlanCard } from './sections/PlanCard';
import styles from './styles';

const SCREEN = 'J1';
const LOAD_FAILED = 'offers_failed';

// J1 «Що дає підписка», one line per row of the table.
const BENEFITS: readonly { key: 'cooking' | 'ai' | 'book' | 'shopping'; icon: IconName }[] = [
  { key: 'cooking', icon: 'timer' },
  { key: 'ai', icon: 'spark' },
  { key: 'book', icon: 'book' },
  { key: 'shopping', icon: 'cart' },
];

// The plan chosen when J1 opens (assumption, docs/06-interactions/J-system.md).
const DEFAULT_PLAN: PlanId = 'annual';

// Outside render: the restore needs the time it happened at.
const nowMs = () => Date.now();

const errorCode = (error: unknown): string =>
  error instanceof PurchaseError ? error.code : 'store_error';

// J1 · Пейвол (docs/06-interactions/J-system.md): what the subscription gives, two plans with the
// store's prices, «Продовжити», «Відновити покупки». Always closes; a purchase or a restore closes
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

  const cards = offers.data ? planCards(offers.data) : [];
  const currency = (plan: PlanId) =>
    offers.data?.find(offer => offer.plan === plan)?.currency ?? 'USD';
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
      const result = await buyPlan(plan);
      track('purchase_succeeded', { plan, is_intro_offer: result.isIntroOffer });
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

  const cardProps = (card: PlanCardData) =>
    card.plan === 'weekly'
      ? {
          title: t('paywall.plans.weekly'),
          badge:
            card.percentOff > 0 ? t('paywall.introBadge', { percent: card.percentOff }) : undefined,
          caption: card.isIntro
            ? t('paywall.weeklyThen', { price: money(card.regular, 'weekly') })
            : undefined,
          regularPrice: card.charged < card.regular ? money(card.regular, 'weekly') : undefined,
          chargedPrice: money(card.charged, 'weekly'),
          chargedNote: t(card.isIntro ? 'paywall.firstWeek' : 'paywall.perWeek'),
        }
      : {
          title: t('paywall.plans.annual'),
          badge:
            card.percentOff > 0
              ? t('paywall.annualBadge', { percent: card.percentOff })
              : undefined,
          caption:
            card.perWeek !== undefined && card.weeklyPrice !== undefined
              ? t('paywall.annualPerWeek', {
                  perWeek: money(card.perWeek, 'annual'),
                  weekly: money(card.weeklyPrice, 'annual'),
                })
              : undefined,
          regularPrice: card.charged < card.regular ? money(card.regular, 'annual') : undefined,
          chargedPrice: money(card.charged, 'annual'),
          chargedNote: t('paywall.perYear'),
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
    <Screen hasTopInset hasBottomInset testID="screen-J1">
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
            <View key={benefit.key} style={styles.benefit}>
              <Icon name={benefit.icon} intent="accent" />
              <View style={styles.benefitText}>
                <StyledText variant="body">{t(`paywall.benefits.${benefit.key}`)}</StyledText>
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
