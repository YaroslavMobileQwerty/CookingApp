import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Chip } from '~/shared/ui/components/Chip';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { RecipeCard } from '~/widgets/RecipeCard';

import styles from './styles';
import type { ResultChip, SearchResultsProps } from './types';

// The next twenty are asked for two screens before the end of the list, so they and their covers
// are on the device by the time the list gets there.
const NEXT_PAGE_THRESHOLD = 2;

const chipKey = (chip: ResultChip): string =>
  chip.kind === 'scope' ? `scope-${chip.scope}` : `${chip.filter.filter}-${chip.filter.value}`;

// C1 · «Результати»: the chips of what the search is narrowed by (the place, then the filters) and
// the cards, twenty at a time. The chips run to the screen edges and scroll past them.
export const SearchResults = ({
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
              key={chipKey(chip)}
              label={chip.label}
              isSelected
              isRemovable
              accessibilityLabel={t('search.chip.removeHint', { label: chip.label })}
              onPress={() => onRemoveChip(chip)}
              testID={`search-chip-${chipKey(chip)}`}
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
          showsVerticalScrollIndicator={false}
          onEndReached={onEndReached}
          onEndReachedThreshold={NEXT_PAGE_THRESHOLD}
          renderItem={({ item, index }) => (
            <RecipeCard
              title={item.title}
              meta={item.meta}
              parallel={item.parallel}
              process={item.process}
              coverPhoto={item.coverPhoto}
              coverBlurhash={item.coverBlurhash}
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
