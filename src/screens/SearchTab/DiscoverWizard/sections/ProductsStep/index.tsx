import { type ComponentRef, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { Chip } from '~/shared/ui/components/Chip';
import type { RevealTarget } from '~/shared/ui/components/FormScroll/types';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { ProductChoice, ProductsStepProps } from './types';

// C3 · крок 1 «Що є вдома»: search, «Сфотографувати» (C4), category tabs, «Завжди є вдома» and
// the grid of products. It scrolls with the screen's header; a category tab hands the screen the
// section to bring up.
export const ProductsStep = ({
  query,
  onQueryChange,
  categories,
  found,
  selected,
  onToggle,
  onCategory,
  pantry,
  pantryOptions,
  isPantryOpen,
  onPantryOpen,
  onPantryClose,
  onTogglePantry,
  onPhoto,
}: ProductsStepProps) => {
  const { t } = useTranslation();
  // The category sections on screen, kept by a callback ref: a tab hands one to the screen.
  const sections = useRef(new Map<string, ComponentRef<typeof View>>());
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const goToCategory = (categoryId: string) => {
    setActiveCategory(categoryId);
    const section: RevealTarget = { current: sections.current.get(categoryId) ?? null };
    onCategory(categoryId, section);
  };

  const renderChips = (products: ProductChoice[], fromSearch: boolean) => (
    <View style={styles.chips}>
      {products.map(product => (
        <Chip
          key={product.id}
          label={product.name}
          isSelected={selected.includes(product.id)}
          onPress={() => onToggle(product.id, fromSearch)}
          testID={`discover-product-${product.id}`}
        />
      ))}
    </View>
  );

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <TextInputField
          value={query}
          onChangeText={onQueryChange}
          placeholder={t('discover.products.search')}
          icon="search"
          returnKeyType="search"
          autoCorrect={false}
          testID="discover-product-search"
        />
        <Button
          label={t('discover.photo.open')}
          icon="camera"
          variant="secondary"
          size="md"
          onPress={onPhoto}
          testID="discover-photo"
        />
        {found === null && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabs}
            testID="discover-categories"
          >
            {categories.map(category => (
              <Chip
                key={category.id}
                label={category.title}
                tone="ink"
                isSelected={activeCategory === category.id}
                onPress={() => goToCategory(category.id)}
                testID={`discover-category-${category.id}`}
              />
            ))}
          </ScrollView>
        )}
      </View>
      <View style={styles.content}>
        <Card testID="discover-pantry">
          <View style={styles.pantry}>
            <View style={styles.pantryHead}>
              <View style={styles.pantryText}>
                <StyledText variant="body" semibold accessibilityRole="header">
                  {t('discover.pantry.title')}
                </StyledText>
                {!isPantryOpen && (
                  <StyledText variant="meta" secondary testID="discover-pantry-summary">
                    {pantry.length > 0
                      ? pantry.map(product => product.name).join(', ')
                      : t('discover.pantry.empty')}
                  </StyledText>
                )}
              </View>
              <Button
                label={isPantryOpen ? t('discover.pantry.done') : t('discover.pantry.change')}
                variant="ghost"
                size="md"
                onPress={isPantryOpen ? onPantryClose : onPantryOpen}
                testID="discover-pantry-toggle"
              />
            </View>
            {isPantryOpen && (
              <>
                <StyledText variant="meta" secondary>
                  {t('discover.pantry.hint')}
                </StyledText>
                <View style={styles.chips}>
                  {pantryOptions.map(product => (
                    <Chip
                      key={product.id}
                      label={product.name}
                      tone="ink"
                      isSelected={pantry.some(item => item.id === product.id)}
                      onPress={() => onTogglePantry(product.id)}
                      testID={`discover-pantry-${product.id}`}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        </Card>
        {found !== null ? (
          <View style={styles.section}>
            {found.length > 0 ? (
              renderChips(found, true)
            ) : (
              <StyledText variant="body" secondary testID="discover-products-none">
                {t('discover.products.none')}
              </StyledText>
            )}
          </View>
        ) : (
          categories.map(category => (
            <View
              key={category.id}
              ref={node => {
                if (node) sections.current.set(category.id, node);
                else sections.current.delete(category.id);
              }}
              style={styles.section}
              testID={`discover-section-${category.id}`}
            >
              <StyledText variant="overline" secondary accessibilityRole="header">
                {category.title}
              </StyledText>
              {renderChips(category.products, false)}
            </View>
          ))
        )}
      </View>
    </View>
  );
};
