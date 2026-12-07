import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import {
  canGenerate,
  GENERATE_CHIPS,
  type GenerateRequest,
  generateTastes,
  MAX_GENERATE_PROMPT,
} from '~/domain/ai/generate';
import { productName } from '~/domain/products/catalog';
import type { RecipeLocale } from '~/domain/recipe/types';
import { AiError, cancelGeneration, generateRecipe } from '~/shared/api/ai';
import { findProduct } from '~/shared/api/products';
import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { track } from '~/shared/services/analytics';
import { startGeneratedDraft } from '~/shared/services/book';
import { newUuid } from '~/shared/services/ids';
import { useNewRecipeVisibility } from '~/shared/hooks/useNewRecipeVisibility';
import { useDiscoverStore } from '~/shared/store/discover';
import { useGenerateStore } from '~/shared/store/generate';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Toggle } from '~/shared/ui/components/Toggle';

import { ProductStrip } from './sections/ProductStrip';
import { Waiting } from './sections/Waiting';
import styles from './styles';

const SCREEN = 'E6';
// E6 «Чип-приклад»: three examples (agent-written copy, docs/owner-questions.md).
const EXAMPLES = [0, 1, 2] as const;

// `generate_succeeded.duration_ms`: from «Згенерувати» to the answer.
const elapsedMs = (startedAt: number): number => Math.max(0, Date.now() - startedAt);

// E6 · AI-генерація (docs/06-interactions/E-create.md): a request, examples, clarifying chips,
// «Врахувати мої смаки», the products from C5, then a recipe on tracks checked on E7. The form
// lives in `useGenerateStore`, so «Згенерувати ще раз» on E7 (`from=review`) brings it back.
export const GenerateScreen = () => {
  const { t, i18n } = useTranslation();
  const newRecipeVisibility = useNewRecipeVisibility();
  const router = useRouter();
  const locale = i18n.language as RecipeLocale;
  // C1 «Згенерувати рецепт» brings the query it found nothing for (`from=search`, `query`).
  const { from, query } = useLocalSearchParams<{ from?: string; query?: string }>();
  const { prompt, chips, useTastes, products, remaining } = useGenerateStore();
  const { start, setPrompt, toggleChip, setUseTastes, removeProduct, setRemaining } =
    useGenerateStore();
  const tastes = usePreferencesStore(state => state.tastes);
  const showToast = useToastStore(state => state.show);
  const [isWaiting, setIsWaiting] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const requestId = useRef<string | null>(null);
  const { openPaywall, requireSubscription } = usePaywallGate();

  // A fresh form each time E6 opens, with C5's products; E7 «Згенерувати ще раз» keeps the last one.
  useEffect(() => {
    if (from === 'review') return;
    const ids = from === 'discover' ? useDiscoverStore.getState().products : [];
    start(
      ids.map(id => {
        const product = findProduct(id);
        return { key: `p:${id}`, name: product ? productName(product, locale) : id };
      }),
    );
    if (from === 'search' && query) setPrompt(query);
  }, [from, query, locale, start, setPrompt]);

  // Leaving the screen stops waiting for an answer nobody will see.
  useEffect(() => () => pending.current?.abort(), []);

  const isReady = canGenerate(
    prompt,
    products.map(product => product.name),
  );

  const goBack = () => {
    pending.current?.abort();
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const pickExample = (position: number) => {
    setPrompt(t(`generate.examples.${position}` as 'generate.examples.0'));
    track('generate_example_tapped', { position });
  };

  const pressChip = (chip: (typeof GENERATE_CHIPS)[number]) => {
    const selected = !chips.includes(chip);
    toggleChip(chip);
    track('generate_chip_toggled', { chip, selected });
  };

  const changeTastes = (enabled: boolean) => {
    setUseTastes(enabled);
    track('generate_tastes_toggled', { enabled });
  };

  // J1 · «Ліміт на сьогодні вичерпано» for a subscriber; E6 counts it as `generate_limit_reached`.
  const limitReached = () => {
    setRemaining(0);
    track('generate_limit_reached');
    showToast(t('ai.limitReached'));
  };

  const showRemaining = () => {
    if (remaining === 0) limitReached();
    else showToast(t('generate.remainingHint'));
  };

  const submit = async (startedAt: number) => {
    const text = prompt.trim();
    const names = products.map(product => product.name);
    const request: GenerateRequest = {
      locale,
      prompt: text,
      chips,
      products: names,
      ...(useTastes ? { tastes: generateTastes(tastes) } : {}),
    };
    track('generate_submitted', {
      prompt_length: text.length,
      chips_count: chips.length,
      products_count: names.length,
      use_tastes: useTastes,
    });
    const controller = new AbortController();
    pending.current = controller;
    requestId.current = newUuid();
    setIsWaiting(true);
    try {
      const reply = await generateRecipe(request, {
        signal: controller.signal,
        requestId: requestId.current,
      });
      setRemaining(reply.remaining);
      const draft = startGeneratedDraft({
        recipe: reply.result.recipe,
        marks: reply.result.uncertain,
        visibility: newRecipeVisibility,
        now: startedAt,
      });
      track('generate_succeeded', {
        duration_ms: elapsedMs(startedAt),
        steps_count: reply.result.recipe.steps.length,
      });
      router.replace({ pathname: '/review/[draftId]', params: { draftId: draft.id } });
    } catch (error) {
      const code = error instanceof AiError ? error.code : 'unavailable';
      if (code === 'cancelled') return;
      if (code === 'subscription_required') {
        openPaywall('ai_feature', () => void submit(Date.now()));
        return;
      }
      if (code === 'limit_reached') {
        limitReached();
        return;
      }
      track('generate_failed', { reason: code });
      showToast(t('generate.failed'), {
        label: t('generate.retry'),
        onPress: () => void submit(Date.now()),
      });
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setIsWaiting(false);
      }
    }
  };

  // «Скасувати — спроба не списується»: the server gives the action back (Т61).
  const cancel = () => {
    pending.current?.abort();
    pending.current = null;
    if (requestId.current) cancelGeneration(requestId.current);
    requestId.current = null;
    setIsWaiting(false);
    track('generate_cancelled');
  };

  return (
    <Screen hasTopInset hasBottomInset testID="screen-E6">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={goBack}
          testID="generate-back"
        />
        {remaining !== null && (
          <Button
            label={t('generate.remaining', { left: remaining })}
            variant="ghost"
            size="md"
            onPress={showRemaining}
            testID="generate-remaining"
          />
        )}
      </View>
      {isWaiting ? (
        <Waiting onCancel={cancel} />
      ) : (
        <>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <StyledText variant="titleMd" accessibilityRole="header">
              {t('generate.title')}
            </StyledText>
            <TextInputField
              value={prompt}
              onChangeText={setPrompt}
              placeholder={t('generate.placeholder')}
              maxLength={MAX_GENERATE_PROMPT}
              isMultiline
              testID="generate-prompt"
            />
            <View style={styles.chips}>
              {EXAMPLES.map(position => (
                <Chip
                  key={position}
                  label={t(`generate.examples.${position}`)}
                  isSelected={false}
                  onPress={() => pickExample(position)}
                  testID={`generate-example-${position}`}
                />
              ))}
            </View>
            {products.length > 0 && (
              <View style={styles.group}>
                <StyledText variant="overline" secondary accessibilityRole="header">
                  {t('generate.productsTitle')}
                </StyledText>
                <ProductStrip products={products} onRemove={removeProduct} />
              </View>
            )}
            <View style={styles.group}>
              <StyledText variant="overline" secondary accessibilityRole="header">
                {t('generate.chipsTitle')}
              </StyledText>
              <View style={styles.chips}>
                {GENERATE_CHIPS.map(chip => (
                  <Chip
                    key={chip}
                    label={t(`generate.chips.${chip}`)}
                    isSelected={chips.includes(chip)}
                    onPress={() => pressChip(chip)}
                    testID={`generate-chip-${chip}`}
                  />
                ))}
              </View>
            </View>
            <View style={styles.tastes}>
              <View style={styles.tastesLabel}>
                <StyledText variant="body">{t('generate.useTastes')}</StyledText>
              </View>
              <Toggle
                isOn={useTastes}
                onToggle={changeTastes}
                accessibilityLabel={t('generate.useTastes')}
                testID="generate-tastes"
              />
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <Button
              label={t('generate.submit')}
              icon="spark"
              isDisabled={!isReady}
              onPress={() => requireSubscription('ai_feature', () => void submit(Date.now()))}
              testID="generate-submit"
            />
          </View>
        </>
      )}
    </Screen>
  );
};
