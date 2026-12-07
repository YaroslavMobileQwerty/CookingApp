import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Badge } from '~/shared/ui/components/Badge';
import { Chip } from '~/shared/ui/components/Chip';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { RecipeCard } from '~/widgets/RecipeCard';

import styles from './styles';
import type { SearchResultsProps, SearchScope } from './types';

// C1 · «Результати»: the scope switch, the filters button with its count, the active filter chips
// and the cards, twenty at a time.
export const SearchResults = ({
  scope,
  onScope,
  activeCount,
  onOpenFilters,
  chips,
  onRemoveChip,
  state,
  items,
  onOpen,
  onAuthor,
  onBookmark,
  onEndReached,
  isLoadingMore,
  onRetry,
  isRetrying,
  canReset,
  onReset,
  onGenerate,
}: SearchResultsProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  return (
    <View style={styles.root}>
      <View style={styles.controls}>
        <View style={styles.scope}>
          <SegmentedControl<SearchScope>
            options={[
              { value: 'all', label: t('search.scope.all') },
              { value: 'friends', label: t('search.scope.friends') },
              { value: 'book', label: t('search.scope.book') },
            ]}
            selectedValue={scope}
            onChange={onScope}
            testID="search-scope"
          />
        </View>
        <View style={styles.filterButton}>
          <IconButton
            icon="filter"
            accessibilityLabel={
              activeCount > 0
                ? t('search.filtersButtonCount', { count: activeCount })
                : t('search.filtersButton')
            }
            onPress={onOpenFilters}
            testID="search-filters"
          />
          {activeCount > 0 && (
            <View style={styles.badge} pointerEvents="none">
              <Badge count={activeCount} testID="search-filters-count" />
            </View>
          )}
        </View>
      </View>
      {chips.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chips}
          contentContainerStyle={styles.chipsContent}
          testID="search-chips"
        >
          {chips.map(chip => (
            <Chip
              key={`${chip.filter.filter}-${chip.filter.value}`}
              label={chip.label}
              isSelected
              isRemovable
              tone="ink"
              accessibilityLabel={t('search.chip.removeHint', { label: chip.label })}
              onPress={() => onRemoveChip(chip)}
              testID={`search-chip-${chip.filter.filter}-${chip.filter.value}`}
            />
          ))}
        </ScrollView>
      )}
      {state === 'loading' && (
        <View style={styles.loading} testID="search-loading">
          <Skeleton height={theme.metrics.listItem} />
          <Skeleton height={theme.metrics.listItem} />
          <Skeleton height={theme.metrics.listItem} />
        </View>
      )}
      {state === 'error' && (
        <View style={styles.state}>
          <ErrorState
            icon="search"
            title={t('search.error.title')}
            message={t('search.error.message')}
            onRetry={onRetry}
            isRetrying={isRetrying}
            testID="search-error"
          />
        </View>
      )}
      {state === 'empty' && (
        <View style={styles.state}>
          <EmptyState
            icon="search"
            title={t('search.empty.title')}
            message={t('search.empty.message')}
            action={
              canReset
                ? { label: t('search.empty.reset'), onPress: onReset }
                : { label: t('search.empty.generate'), onPress: onGenerate }
            }
            secondaryAction={
              canReset ? { label: t('search.empty.generate'), onPress: onGenerate } : undefined
            }
            testID="search-empty"
          />
        </View>
      )}
      {state === 'list' && (
        <FlatList
          style={styles.list}
          contentContainerStyle={styles.listContent}
          data={items}
          keyExtractor={item => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onEndReached={onEndReached}
          onEndReachedThreshold={0.5}
          renderItem={({ item, index }) => (
            <RecipeCard
              title={item.title}
              meta={item.meta}
              parallel={item.parallel}
              process={item.process}
              coverPhoto={item.coverPhoto}
              hasDivider={index > 0}
              onPress={() => onOpen(item, index)}
              author={
                item.authorLabel
                  ? {
                      label: item.authorLabel,
                      onPress: () => onAuthor(item),
                      testID: `search-author-${item.id}`,
                    }
                  : undefined
              }
              bookmark={
                item.isSaved === undefined
                  ? undefined
                  : {
                      isSaved: item.isSaved,
                      accessibilityLabel: item.isSaved ? t('search.unsave') : t('search.save'),
                      onPress: () => onBookmark(item),
                      testID: `search-bookmark-${item.id}`,
                    }
              }
              testID={`search-result-${item.id}`}
            />
          )}
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.more} testID="search-loading-more">
                <Skeleton height={theme.metrics.listItem} />
              </View>
            ) : undefined
          }
          testID="search-results"
        />
      )}
    </View>
  );
};
