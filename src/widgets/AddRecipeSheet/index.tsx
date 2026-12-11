import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { matchesQuery, recipeItem } from '~/domain/book/list';
import type { Recipe } from '~/domain/recipe/types';
import { hitFromRecipe } from '~/shared/api/search';
import { useRecipeCardItems } from '~/shared/hooks/useRecipeCardItems';
import { Badge } from '~/shared/ui/components/Badge';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Chip } from '~/shared/ui/components/Chip';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Icon } from '~/shared/ui/icons/Icon';
import { RecipeCard } from '~/widgets/RecipeCard';

import styles from './styles';
import type { AddRecipeSheetProps } from './types';

export const ADD_RECIPE_SHEET = 'sheet_add_recipe';

const byQuery = (recipes: Recipe[], query: string) =>
  recipes.filter(recipe => matchesQuery(recipeItem(recipe, 0), query));

const Heading = ({ title, hint }: { title: string; hint?: string }) => (
  <View style={styles.heading}>
    <StyledText variant="titleSm" accessibilityRole="header">
      {title}
    </StyledText>
    {hint && (
      <StyledText variant="meta" secondary>
        {hint}
      </StyledText>
    )}
  </View>
);

// `sheet_add_recipe`: a recipe picker. Rows carry the cover (the main process without one), the
// title and the time.
// - F1 «Додати ще страву»: the book on the device, so no network is needed; a recipe already in
//   the session has a mark and is not pressable; the field also searches all recipes.
// - B1 «Обрати рецепт» (decision 11.12.2026, board «PickAFilters»): a round field with the filter
//   button and chips; while nothing is typed «З моєї книги» and the caller's sections («На обід»,
//   «Почни з цих»); once something is typed or a filter is on, only results: «У книзі», «Усі
//   рецепти».
export const AddRecipeSheet = ({
  isOpen,
  title,
  recipes,
  inSession,
  onPick,
  onDismiss,
  onQueryChange,
  everywhere,
  filters,
  filterBook = byQuery,
  sections,
  bookTitle,
  emptyBookHint,
}: AddRecipeSheetProps) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const isPicker = sections !== undefined;
  const chips = filters?.chips ?? [];
  const isSearching = query.trim().length > 0 || chips.length > 0;

  const shown = useMemo(
    () => (isSearching ? filterBook(recipes, query) : recipes),
    [isSearching, filterBook, recipes, query],
  );
  const shownHits = useMemo(() => shown.map(hitFromRecipe), [shown]);
  const bookItems = useRecipeCardItems(shownHits);
  // A recipe that is in the book already stands among the book's rows.
  const inBook = useMemo(() => new Set(recipes.map(recipe => recipe.id)), [recipes]);
  const found = useMemo(
    () => (everywhere?.hits ?? []).filter(hit => !inBook.has(hit.id)),
    [everywhere?.hits, inBook],
  );
  const foundItems = useRecipeCardItems(found);
  const isSearchingEverywhere = everywhere !== undefined && everywhere.state !== 'idle';
  const others = recipes.filter(recipe => !inSession.has(recipe.id));

  const changeQuery = (next: string) => {
    setQuery(next);
    onQueryChange?.(next);
  };

  const dismiss = () => {
    changeQuery('');
    onDismiss();
  };

  const everywhereNote = (): string | null => {
    if (!everywhere) return null;
    if (everywhere.state === 'loading') return t('cooking.prep.pickerSearching');
    if (everywhere.state === 'offline') return t('cooking.prep.pickerOffline');
    if (everywhere.state === 'failed') return t('cooking.prep.pickerSearchFailed');
    if (everywhere.state === 'ready' && found.length === 0) {
      return t('cooking.prep.pickerEverywhereNone');
    }
    return null;
  };
  const note = everywhereNote();

  const bookHeading = !isPicker
    ? null
    : isSearching
      ? t('home.picker.inBook')
      : (bookTitle ?? null);

  return (
    <BottomSheet
      code={ADD_RECIPE_SHEET}
      isOpen={isOpen}
      onDismiss={dismiss}
      hasCloseButton
      isScrollable
    >
      <View style={styles.content} testID="add-recipe-sheet">
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header">
            {title ?? t('cooking.prep.pickerTitle')}
          </StyledText>
        </View>
        {(recipes.length > 0 || everywhere || isPicker) && (
          <View style={styles.searchRow}>
            <View style={styles.field}>
              <TextInputField
                value={query}
                onChangeText={changeQuery}
                placeholder={t('cooking.prep.pickerSearch')}
                icon="search"
                isRound
                returnKeyType="search"
                autoCorrect={false}
                testID="add-recipe-search"
              />
            </View>
            {filters && (
              <View>
                <IconButton
                  icon="filter"
                  accessibilityLabel={
                    chips.length > 0
                      ? t('search.filtersButtonCount', { count: chips.length })
                      : t('search.filtersButton')
                  }
                  onPress={filters.onOpen}
                  testID="add-recipe-filters"
                />
                {chips.length > 0 && (
                  <View style={styles.badge} pointerEvents="none">
                    <Badge count={chips.length} testID="add-recipe-filters-count" />
                  </View>
                )}
              </View>
            )}
          </View>
        )}
        {filters && chips.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chips}
            contentContainerStyle={styles.chipsContent}
            keyboardShouldPersistTaps="handled"
          >
            {chips.map(chip => (
              <Chip
                key={chip.key}
                label={chip.label}
                isSelected
                isRemovable
                accessibilityLabel={t('search.chip.removeHint', { label: chip.label })}
                onPress={() => filters.onRemove(chip.key)}
                testID={`add-recipe-chip-${chip.key}`}
              />
            ))}
          </ScrollView>
        )}

        {!isPicker && others.length === 0 && !isSearchingEverywhere && (
          <StyledText variant="body" secondary>
            {t('cooking.prep.pickerEmpty')}
          </StyledText>
        )}
        {!isPicker && others.length > 0 && shown.length === 0 && (
          <StyledText variant="body" secondary>
            {t('cooking.prep.pickerNothingFound')}
          </StyledText>
        )}
        {isPicker && recipes.length === 0 && !isSearching && emptyBookHint && (
          <View style={styles.hint} testID="add-recipe-empty-book">
            <Icon name="book" intent="accent" />
            <View style={styles.hintText}>
              <StyledText variant="caption" accent>
                {emptyBookHint}
              </StyledText>
            </View>
          </View>
        )}

        {bookItems.length > 0 && (
          <View style={styles.section}>
            {bookHeading && <Heading title={bookHeading} />}
            <View>
              {bookItems.map((item, index) => {
                const recipe = shown[index];
                const isIn = inSession.has(item.id);
                return (
                  <RecipeCard
                    key={item.id}
                    {...item}
                    mark={
                      isIn ? { label: t('cooking.prep.inSession'), isAccent: false } : undefined
                    }
                    onPress={isIn || !recipe ? undefined : () => onPick(recipe, index)}
                    hasDivider={index > 0}
                    testID={`add-recipe-${item.id}`}
                  />
                );
              })}
            </View>
          </View>
        )}

        {isSearchingEverywhere && (
          <View style={styles.section} testID="add-recipe-everywhere">
            <Heading title={t('cooking.prep.pickerEverywhere')} />
            {note && (
              <StyledText variant="body" secondary testID="add-recipe-everywhere-note">
                {note}
              </StyledText>
            )}
            <View>
              {foundItems.map((item, index) => {
                const hit = found[index];
                const isIn = inSession.has(item.id);
                const isPending = everywhere.pendingId === item.id;
                const mark = isIn
                  ? t('cooking.prep.inSession')
                  : isPending
                    ? t('cooking.prep.pickerLoading')
                    : undefined;
                return (
                  <RecipeCard
                    key={item.id}
                    {...item}
                    mark={mark ? { label: mark, isAccent: false } : undefined}
                    onPress={
                      isIn || !hit || everywhere.pendingId !== null
                        ? undefined
                        : () => everywhere.onPick(hit, index)
                    }
                    hasDivider={index > 0}
                    testID={`add-recipe-everywhere-${item.id}`}
                  />
                );
              })}
            </View>
          </View>
        )}

        {!isSearching &&
          sections?.map(section =>
            section.items.length === 0 ? null : (
              <View key={section.key} style={styles.section} testID={`add-recipe-${section.key}`}>
                <Heading title={section.title} hint={section.hint} />
                <View>
                  {section.items.map((item, index) => (
                    <RecipeCard
                      key={item.id}
                      {...item}
                      onPress={() => section.onPick(item, index)}
                      hasDivider={index > 0}
                      testID={`add-recipe-${section.key}-${item.id}`}
                    />
                  ))}
                </View>
              </View>
            ),
          )}
      </View>
    </BottomSheet>
  );
};
