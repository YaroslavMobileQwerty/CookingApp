import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, View } from 'react-native';

import { frequentProducts } from '~/domain/discover/match';
import { type Product, productName, productWords } from '~/domain/products/catalog';
import type { RecipeLocale } from '~/domain/recipe/types';
import { DEPARTMENTS } from '~/domain/shopping/departments';
import { normalizeName } from '~/domain/shopping/merge';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useDeviceRecipes } from '~/shared/api/queries/recipes';
import { useDiscoverSubmit } from '~/shared/hooks/useDiscoverSubmit';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { Button } from '~/shared/ui/components/Button';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import type { FormScrollHandle, RevealTarget } from '~/shared/ui/components/FormScroll/types';
import { Screen } from '~/shared/ui/components/Screen';
import { DiscoverHeader } from '~/widgets/DiscoverHeader';

import { ProductsList } from './sections/ProductsList';
import type { ProductCategory, ProductChoice } from './sections/ProductsList/types';
import styles from './styles';

const SCREEN = 'C3';
// «×» leaves the flow: this screen and the entry under it.
const FLOW_SCREENS = 2;

// C3 · шлях «Що є вдома» (docs/06-interactions/C-search.md): products as chips by department,
// «Завжди є вдома», «Підібрати · N» → C5. The header scrolls away; only the button stays.
export const DiscoverProductsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language as RecipeLocale;
  const device = useDeviceRecipes();
  const { products, pantry, toggleProduct, togglePantry } = useDiscoverStore();
  const { products: catalogue, find: findProduct } = useProductCatalogue();
  const [query, setQuery] = useState('');
  const [isPantryOpen, setIsPantryOpen] = useState(false);
  const scrollRef = useRef<FormScrollHandle>(null);
  const submit = useDiscoverSubmit();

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

  const goBack = useCallback(
    (method: 'button' | 'hardware') => {
      track('nav_back_tapped', { screen: SCREEN, method });
      if (router.canGoBack()) router.back();
      else router.replace('/discover');
    },
    [router],
  );

  const close = () => {
    track('discover_wizard_closed', { at: 'products' });
    if (router.canDismiss()) router.dismiss(FLOW_SCREENS);
    else router.replace('/');
  };

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack('hardware');
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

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

  const goToCategory = (category: string, section: RevealTarget) => {
    track('discover_category_tapped', { category });
    scrollRef.current?.scrollToTarget(section);
  };

  return (
    <Screen hasTopInset hasBottomInset testID="screen-C3">
      <FormScroll ref={scrollRef}>
        <DiscoverHeader
          onBack={() => goBack('button')}
          onClose={close}
          path={t('discover.entry.products')}
          title={t('discover.products.title')}
          testID="discover-products"
        />
        <ProductsList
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
        />
      </FormScroll>
      <View style={styles.footer}>
        <Button
          label={t('discover.submitCount', { count: products.length })}
          onPress={() => submit('products')}
          isDisabled={products.length === 0}
          testID="discover-submit"
        />
      </View>
    </Screen>
  );
};
