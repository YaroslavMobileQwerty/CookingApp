import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';
import { IconButton } from '~/shared/ui/components/IconButton';

import styles from './styles';
import type { BookFiltersProps } from './types';

// H1 · one row of chips (decision of 07.12.2026): «Усі / Мої / Збережені / Переписані /
// Чернетки», then the collections and «+ Колекція» at the end; «Сортування» beside the row. The
// chips scroll sideways, so the longest translation still fits. A collection chip opens H2, it is
// not a filter.
export const BookFilters = ({
  sections,
  selected,
  onSelect,
  collections,
  onOpenCollection,
  onCreateCollection,
  onSort,
}: BookFiltersProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.row}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chips}
        contentContainerStyle={styles.chipsContent}
        testID="book-chips"
      >
        {sections.map(section => (
          <Chip
            key={section.value}
            label={section.label}
            tone="ink"
            isSelected={section.value === selected}
            onPress={() => onSelect(section.value)}
            testID={`book-section-${section.value}`}
          />
        ))}
        {collections.map(collection => (
          <Chip
            key={collection.id}
            label={collection.name}
            accessibilityLabel={`${collection.name}, ${collection.count}`}
            isSelected={false}
            isAction
            onPress={() => onOpenCollection(collection.id)}
            testID={`book-collection-${collection.id}`}
          />
        ))}
        <Chip
          label={t('book.collections.create')}
          isSelected={false}
          isAction
          onPress={onCreateCollection}
          testID="book-collection-create"
        />
      </ScrollView>
      <IconButton
        icon="filter"
        accessibilityLabel={t('book.sortSheet')}
        onPress={onSort}
        testID="book-sort"
      />
    </View>
  );
};
