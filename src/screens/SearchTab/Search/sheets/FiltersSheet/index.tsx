import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { chipCode, type NegativeChip, negativeChipsFor } from '~/domain/discover/moods';
import type { RecipeLocale } from '~/domain/recipe/types';
import {
  activeCount,
  type Difficulty,
  DIFFICULTIES,
  DISH_TYPES,
  type FilterKey,
  filterGroups,
  resetFilters,
  SEARCH_CUISINES,
  SEARCH_DIETS,
  SEARCH_EQUIPMENT,
  SEARCH_TIMES,
  type SearchFilters,
  toggleIn,
} from '~/domain/search/filters';
import { matchProducts } from '~/domain/search/match';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useSearchCount } from '~/shared/api/queries/search';
import { useDebounced } from '~/shared/hooks/useDebounced';
import { track } from '~/shared/services/analytics';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { FiltersSheetProps } from './types';

export const FILTERS_SHEET = 'sheet_filters';
const COUNT_DELAY_MS = 400;

// C2 · Фільтри (docs/06-interactions/C-search.md). Changes stay in the sheet until «Показати N»;
// closing it any other way drops them.
export const FiltersSheet = ({
  isOpen,
  applied,
  fromTastes,
  scope,
  query,
  countOnDevice,
  labels,
  onApply,
  onDismiss,
}: FiltersSheetProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const { label, withoutLabel, productName } = labels;
  const [draft, setDraft] = useState(applied);
  const [typed, setTyped] = useState('');

  // Each opening starts from the filters in force.
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setDraft(applied);
      setTyped('');
    }
  }

  const settled = useDebounced(draft, COUNT_DELAY_MS);
  const serverCount = useSearchCount(
    scope === 'friends' ? 'friends' : 'all',
    query,
    settled,
    isOpen && scope !== 'book',
  );
  const count = scope === 'book' ? countOnDevice(settled) : serverCount.data;

  const toggled = (filter: FilterKey, value: string, selected: boolean, next: SearchFilters) => {
    setDraft(next);
    track('filter_toggled', { filter, value, selected });
  };

  const pickTime = (minutes: number | null) => {
    if (draft.maxMin === minutes) return;
    toggled('time', minutes === null ? 'any' : String(minutes), true, {
      ...draft,
      maxMin: minutes,
    });
  };

  const pickDifficulty = (difficulty: Difficulty) => {
    const selected = draft.difficulty !== difficulty;
    toggled('difficulty', difficulty, selected, {
      ...draft,
      difficulty: selected ? difficulty : null,
    });
  };

  const { products: catalogue } = useProductCatalogue();
  const withoutChips = useMemo<NegativeChip[]>(() => {
    const base = negativeChipsFor(fromTastes);
    return [...base, ...draft.without.filter(chip => !base.includes(chip))];
  }, [fromTastes, draft.without]);

  const suggestions = useMemo(
    () =>
      matchProducts(catalogue, typed, locale).filter(
        product => !draft.withoutProducts.includes(product.id),
      ),
    [catalogue, typed, locale, draft.withoutProducts],
  );

  const addProduct = (id: string) => {
    setTyped('');
    toggled('without_product', id, true, {
      ...draft,
      withoutProducts: [...draft.withoutProducts, id],
    });
  };

  const reset = () => {
    setDraft(resetFilters(fromTastes));
    track('filters_reset', { source: 'filters_sheet' });
  };

  const apply = () => {
    track('filters_applied', { active_count: activeCount(draft), filters: filterGroups(draft) });
    onApply(draft);
  };

  const applyLabel =
    count === undefined
      ? t('search.sheet.apply')
      : count === 0
        ? t('search.sheet.nothing')
        : t('search.sheet.show', { count });

  return (
    <BottomSheet code={FILTERS_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="filters-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('search.sheet.title')}
        </StyledText>
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.group}>
            <StyledText variant="meta" secondary>
              {t('search.sheet.time')}
            </StyledText>
            <View style={styles.chips}>
              {SEARCH_TIMES.map(minutes => (
                <Chip
                  key={minutes}
                  label={t('discover.time.upTo', { minutes })}
                  isSelected={draft.maxMin === minutes}
                  onPress={() => pickTime(minutes)}
                  testID={`filters-time-${minutes}`}
                />
              ))}
              <Chip
                label={t('search.sheet.anyTime')}
                isSelected={draft.maxMin === null}
                onPress={() => pickTime(null)}
                testID="filters-time-any"
              />
            </View>
          </View>
          <View style={styles.group}>
            <StyledText variant="meta" secondary>
              {t('search.sheet.difficulty')}
            </StyledText>
            <View style={styles.chips}>
              {DIFFICULTIES.map(difficulty => (
                <Chip
                  key={difficulty}
                  label={label({ filter: 'difficulty', value: difficulty })}
                  isSelected={draft.difficulty === difficulty}
                  onPress={() => pickDifficulty(difficulty)}
                  testID={`filters-difficulty-${difficulty}`}
                />
              ))}
            </View>
          </View>
          <View style={styles.group}>
            <StyledText variant="meta" secondary>
              {t('search.sheet.cuisine')}
            </StyledText>
            <View style={styles.chips}>
              {SEARCH_CUISINES.map(value => {
                const selected = draft.cuisines.includes(value);
                return (
                  <Chip
                    key={value}
                    label={label({ filter: 'cuisine', value })}
                    isSelected={selected}
                    onPress={() =>
                      toggled('cuisine', value, !selected, {
                        ...draft,
                        cuisines: toggleIn(draft.cuisines, value),
                      })
                    }
                    testID={`filters-cuisine-${value}`}
                  />
                );
              })}
            </View>
          </View>
          <View style={styles.group}>
            <StyledText variant="meta" secondary>
              {t('search.sheet.dishType')}
            </StyledText>
            <View style={styles.chips}>
              {DISH_TYPES.map(value => {
                const selected = draft.dishTypes.includes(value);
                return (
                  <Chip
                    key={value}
                    label={label({ filter: 'dish_type', value })}
                    isSelected={selected}
                    onPress={() =>
                      toggled('dish_type', value, !selected, {
                        ...draft,
                        dishTypes: toggleIn(draft.dishTypes, value),
                      })
                    }
                    testID={`filters-dish_type-${value}`}
                  />
                );
              })}
            </View>
          </View>
          <View style={styles.group}>
            <StyledText variant="meta" secondary>
              {t('search.sheet.diet')}
            </StyledText>
            <View style={styles.chips}>
              {SEARCH_DIETS.map(value => {
                const selected = draft.diets.includes(value);
                return (
                  <Chip
                    key={value}
                    label={label({ filter: 'diet', value })}
                    isSelected={selected}
                    onPress={() =>
                      toggled('diet', value, !selected, {
                        ...draft,
                        diets: toggleIn(draft.diets, value),
                      })
                    }
                    testID={`filters-diet-${value}`}
                  />
                );
              })}
            </View>
          </View>
          <View style={styles.group}>
            <StyledText variant="meta" secondary>
              {t('search.sheet.equipment')}
            </StyledText>
            <View style={styles.chips}>
              {SEARCH_EQUIPMENT.map(value => {
                const selected = draft.equipment.includes(value);
                return (
                  <Chip
                    key={value}
                    label={label({ filter: 'equipment', value })}
                    isSelected={selected}
                    onPress={() =>
                      toggled('equipment', value, !selected, {
                        ...draft,
                        equipment: toggleIn(draft.equipment, value),
                      })
                    }
                    testID={`filters-equipment-${value}`}
                  />
                );
              })}
            </View>
          </View>
          <View style={styles.group}>
            <StyledText variant="meta" secondary>
              {t('search.sheet.without')}
            </StyledText>
            <View style={styles.chips}>
              {withoutChips.map(chip => {
                const selected = draft.without.includes(chip);
                return (
                  <Chip
                    key={chip}
                    label={withoutLabel(chip)}
                    tone="ink"
                    isSelected={selected}
                    onPress={() =>
                      toggled('without', chipCode(chip), !selected, {
                        ...draft,
                        without: toggleIn(draft.without, chip),
                      })
                    }
                    testID={`filters-without-${chipCode(chip)}`}
                  />
                );
              })}
              {draft.withoutProducts.map(id => (
                <Chip
                  key={id}
                  label={t('search.withoutProduct', { name: productName(id) })}
                  tone="ink"
                  isSelected
                  onPress={() =>
                    toggled('without_product', id, false, {
                      ...draft,
                      withoutProducts: draft.withoutProducts.filter(item => item !== id),
                    })
                  }
                  testID={`filters-without-product-${id}`}
                />
              ))}
            </View>
          </View>
          <View style={styles.group}>
            <TextInputField
              label={t('search.sheet.withoutMore')}
              placeholder={t('search.sheet.withoutPlaceholder')}
              value={typed}
              onChangeText={setTyped}
              autoCorrect={false}
              testID="filters-without-field"
            />
            {suggestions.length > 0 && (
              <View style={styles.chips}>
                {suggestions.map(product => (
                  <Chip
                    key={product.id}
                    label={product.names[locale]}
                    isSelected={false}
                    onPress={() => addProduct(product.id)}
                    testID={`filters-without-suggestion-${product.id}`}
                  />
                ))}
              </View>
            )}
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button
            label={t('search.sheet.reset')}
            variant="ghost"
            size="md"
            onPress={reset}
            testID="filters-reset"
          />
          <View style={styles.apply}>
            <Button
              label={applyLabel}
              onPress={apply}
              isLoading={scope !== 'book' && serverCount.isFetching && count === undefined}
              testID="filters-apply"
            />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
};
