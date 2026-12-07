import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';
import { IconButton } from '~/shared/ui/components/IconButton';

import styles from './styles';
import type { BookFiltersProps } from './types';

// H1 · «Закладки «Мої / Збережені / Переписані / Чернетки»» and «Сортування». The chips scroll
// sideways, so the longest translation still fits.
export const BookFilters = ({ sections, selected, onSelect, onSort }: BookFiltersProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.row}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chips}
        contentContainerStyle={styles.chipsContent}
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
