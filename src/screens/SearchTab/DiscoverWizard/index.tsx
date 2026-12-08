import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, View } from 'react-native';

import { frequentProducts, type TimeLimit } from '~/domain/discover/match';
import {
  chipCode,
  type NegativeChip,
  negativeChipsFor,
  negativeFromTastes,
  POSITIVE_MOODS,
  type PositiveChip,
  wishChip,
  wishTagOf,
  wishTagsIn,
} from '~/domain/discover/moods';
import { type Product, productName, productWords } from '~/domain/products/catalog';
import type { RecipeLocale } from '~/domain/recipe/types';
import { DEPARTMENTS } from '~/domain/shopping/departments';
import { normalizeName } from '~/domain/shopping/merge';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useDeviceRecipes } from '~/shared/api/queries/recipes';
import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { track } from '~/shared/services/analytics';
import { type DiscoverStep, useDiscoverStore } from '~/shared/store/discover';
import { usePreferencesStore } from '~/shared/store/preferences';
import { Button } from '~/shared/ui/components/Button';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import type { FormScrollHandle, RevealTarget } from '~/shared/ui/components/FormScroll/types';
import { IconButton } from '~/shared/ui/components/IconButton';
import { ProgressDots } from '~/shared/ui/components/ProgressDots';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';

import { MoodStep } from './sections/MoodStep';
import { OwnWish } from './sections/OwnWish';
import { ProductsStep } from './sections/ProductsStep';
import type { ProductCategory, ProductChoice } from './sections/ProductsStep/types';
import { TimeStep } from './sections/TimeStep';
import styles from './styles';

const SCREEN = 'C3';
const STEPS = 3;

// C3 · «Не знаю, що хочу» (docs/06-interactions/C-search.md): three steps (what is at home, the
// mood, time and servings), then C5. The choice stays while the app runs. The header scrolls
// away with the step under it; only «Далі» stays in place.
export const DiscoverWizardScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const locale = i18n.language as RecipeLocale;
  const device = useDeviceRecipes();
  const tastes = usePreferencesStore(state => state.tastes);
  const {
    step,
    products,
    pantry,
    positive,
    negative,
    timeLimitMin,
    servings,
    setStep,
    toggleProduct,
    togglePantry,
    togglePositive,
    toggleNegative,
    startNegative,
    setTimeLimit,
    setServings,
  } = useDiscoverStore();
  const { products: catalogue, find: findProduct } = useProductCatalogue();
  const [query, setQuery] = useState('');
  const [wish, setWish] = useState('');
  const [isPantryOpen, setIsPantryOpen] = useState(false);
  const scrollRef = useRef<FormScrollHandle>(null);
  const { requireSubscription } = usePaywallGate();
  // The A3 chips shown in step 2 are fixed for this run, so turning one off keeps it in view.
  const [fromTastes] = useState(() => negativeFromTastes(tastes));

  useEffect(() => {
    startNegative(fromTastes);
  }, [fromTastes, startNegative]);

  // Back from a later step goes to the previous one, so the edge swipe that would leave the
  // screen is on only for the first step.
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: step === 1 });
  }, [navigation, step]);

  const choice = useCallback(
    (product: Product): ProductChoice => ({ id: product.id, name: productName(product, locale) }),
    [locale],
  );
  const byName = useCallback(
    (a: ProductChoice, b: ProductChoice) => a.name.localeCompare(b.name, locale),
    [locale],
  );

  const frequent = useMemo(() => frequentProducts(device.data ?? []), [device.data]);

  const categories = useMemo<ProductCategory[]>(() => {
    const offered = catalogue.filter(product => !pantry.includes(product.id));
    const frequentChoices = frequent.flatMap(id => {
      const product = offered.find(item => item.id === id);
      return product ? [choice(product)] : [];
    });
    const departments = DEPARTMENTS.flatMap(department => {
      const items = offered
        .filter(product => product.department === department)
        .map(choice)
        .sort(byName);
      return items.length > 0
        ? [{ id: department, title: t(`shopping.departments.${department}`), products: items }]
        : [];
    });
    return [
      ...(frequentChoices.length > 0
        ? [{ id: 'frequent', title: t('discover.products.frequent'), products: frequentChoices }]
        : []),
      ...departments,
    ];
  }, [catalogue, pantry, frequent, choice, byName, t]);

  const found = useMemo(() => {
    const needle = normalizeName(query);
    if (!needle) return null;
    return catalogue
      .filter(product => !pantry.includes(product.id))
      .filter(product =>
        productWords(product, locale).some(word => normalizeName(word).includes(needle)),
      )
      .map(choice)
      .sort(byName);
  }, [catalogue, pantry, query, choice, byName, locale]);

  const pantryChoices = pantry.flatMap(id => {
    const product = findProduct(id);
    return product ? [choice(product)] : [];
  });
  const pantryOptions = [...new Set([...pantry, ...frequent])].flatMap(id => {
    const product = findProduct(id);
    return product ? [choice(product)] : [];
  });

  const close = useCallback(() => {
    track('discover_wizard_closed', { at_step: step });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router, step]);

  const goBack = useCallback(
    (method: 'button' | 'hardware') => {
      track('nav_back_tapped', { screen: SCREEN, method });
      if (step > 1) setStep((step - 1) as DiscoverStep);
      else close();
    },
    [close, setStep, step],
  );

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack('hardware');
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

  // «Свій варіант»: the tags the recipes on the device have, found by their words.
  const wishTags = useMemo(() => wishTagsIn(device.data ?? []), [device.data]);
  const positiveChips: PositiveChip[] = [
    ...POSITIVE_MOODS,
    ...positive.filter(chip => wishTagOf(chip) !== null),
  ];

  const positiveLabel = useCallback(
    (chip: PositiveChip): string => {
      const tag = wishTagOf(chip);
      return tag
        ? t(`discover.mood.tags.${tag}`)
        : t(`discover.mood.positive.${chip}` as 'discover.mood.positive.quick');
    },
    [t],
  );

  const wishSuggestions = useMemo(() => {
    const needle = normalizeName(wish);
    if (!needle) return null;
    return wishTags
      .map(wishChip)
      .filter(chip => !positive.includes(chip))
      .map(chip => ({ key: chip, label: positiveLabel(chip) }))
      .filter(item => normalizeName(item.label).includes(needle));
  }, [wish, wishTags, positive, positiveLabel]);

  const negativeChips = negativeChipsFor(fromTastes);
  const selectedNegative = negative ?? fromTastes;

  const negativeLabel = (chip: NegativeChip): string => {
    if (chip.startsWith('custom:')) {
      return t('discover.mood.negative.custom', { name: chip.slice('custom:'.length) });
    }
    return t(`discover.mood.negative.${chip.replace(':', '_')}` as 'discover.mood.negative.noMeat');
  };

  const toggleChoice = (productId: string, fromSearch: boolean) => {
    const isSelected = !products.includes(productId);
    toggleProduct(productId);
    track('discover_product_toggled', {
      product_id: productId,
      selected: isSelected,
      source: fromSearch ? 'search' : 'grid',
    });
  };

  const changePantry = (productId: string) => {
    const isSelected = !pantry.includes(productId);
    togglePantry(productId);
    track('pantry_item_toggled', { product_id: productId, selected: isSelected });
  };

  const changePositive = (key: string) => {
    const chip = [...positiveChips, ...wishTags.map(wishChip)].find(item => item === key);
    if (!chip) return;
    const isSelected = !positive.includes(chip);
    togglePositive(chip);
    track('discover_mood_toggled', {
      chip: chipCode(chip),
      polarity: 'positive',
      selected: isSelected,
    });
  };

  const addWish = (key: string) => {
    setWish('');
    changePositive(key);
  };

  const goToCategory = (category: string, section: RevealTarget) => {
    track('discover_category_tapped', { category });
    scrollRef.current?.scrollToTarget(section);
  };

  const changeNegative = (key: string) => {
    const chip = negativeChips.find(item => item === key);
    if (!chip) return;
    const isSelected = !selectedNegative.includes(chip);
    toggleNegative(chip);
    track('discover_mood_toggled', {
      chip: chipCode(chip),
      polarity: 'negative',
      selected: isSelected,
    });
  };

  const changeTime = (limit: TimeLimit) => {
    if (limit === timeLimitMin) return;
    setTimeLimit(limit);
    track('discover_time_selected', { time_limit_min: limit });
  };

  const changeServings = (next: number) => {
    setServings(next);
    const stored = useDiscoverStore.getState().servings;
    if (stored !== servings) track('discover_servings_changed', { servings: stored });
  };

  // «Сфотографувати»: an AI function, so without the subscription J1 opens first (`ai_feature`).
  const openPhoto = () =>
    requireSubscription('ai_feature', () => {
      track('discover_photo_opened');
      router.push('/discover/photo');
    });

  const next = () => {
    if (step === 1) {
      track('discover_step_completed', { step: '1', selected_count: products.length });
      setStep(2);
      return;
    }
    if (step === 2) {
      track('discover_step_completed', {
        step: '2',
        selected_count: positive.length + selectedNegative.length,
      });
      setStep(3);
      return;
    }
    track('discover_submitted', {
      products_count: products.length,
      positive_count: positive.length,
      negative_count: selectedNegative.length,
      time_limit_min: timeLimitMin,
      servings,
    });
    router.push('/discover/results');
  };

  const nextLabel =
    step === 1
      ? products.length > 0
        ? t('discover.nextCount', { selected: products.length })
        : t('discover.next')
      : step === 2
        ? t('discover.next')
        : t('discover.submit');

  return (
    <Screen hasTopInset hasBottomInset testID="screen-C3">
      {/* A new step starts from its top. */}
      <FormScroll key={step} ref={scrollRef}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            {step > 1 ? (
              <IconButton
                icon="back"
                accessibilityLabel={t('common.a11y.back')}
                onPress={() => goBack('button')}
                testID="discover-back"
              />
            ) : (
              <View />
            )}
            <IconButton
              icon="close"
              accessibilityLabel={t('common.a11y.close')}
              onPress={close}
              testID="discover-close"
            />
          </View>
          <ProgressDots
            total={STEPS}
            current={step - 1}
            accessibilityLabel={t('discover.progress', { current: step, total: STEPS })}
          />
          <StyledText variant="titleLg" accessibilityRole="header">
            {t(`discover.steps.${step}`)}
          </StyledText>
        </View>
        {step === 1 && (
          <ProductsStep
            query={query}
            onQueryChange={setQuery}
            categories={categories}
            found={found}
            selected={products}
            onToggle={toggleChoice}
            onCategory={goToCategory}
            pantry={pantryChoices}
            pantryOptions={pantryOptions}
            isPantryOpen={isPantryOpen}
            onPantryOpen={() => setIsPantryOpen(true)}
            onPantryClose={() => setIsPantryOpen(false)}
            onTogglePantry={changePantry}
            onPhoto={openPhoto}
          />
        )}
        {step === 2 && (
          <MoodStep
            positive={positiveChips.map(chip => ({
              key: chip,
              label: positiveLabel(chip),
              isSelected: positive.includes(chip),
            }))}
            negative={negativeChips.map(chip => ({
              key: chip,
              label: negativeLabel(chip),
              isSelected: selectedNegative.includes(chip),
            }))}
            onTogglePositive={changePositive}
            onToggleNegative={changeNegative}
          >
            <OwnWish
              query={wish}
              onQueryChange={setWish}
              suggestions={wishSuggestions}
              onAdd={addWish}
            />
          </MoodStep>
        )}
        {step === 3 && (
          <TimeStep
            timeLimitMin={timeLimitMin}
            onTimeLimit={changeTime}
            servings={servings}
            onServings={changeServings}
          />
        )}
      </FormScroll>
      <View style={styles.footer}>
        <Button label={nextLabel} onPress={next} testID="discover-next" />
      </View>
    </Screen>
  );
};
