import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { BookCollectionsProps } from './types';

// H1 · «Колекція в ряду колекцій» and «+ Колекція».
export const BookCollections = ({ collections, onOpen, onCreate }: BookCollectionsProps) => {
  const { t } = useTranslation();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      testID="book-collections"
    >
      {collections.map(collection => (
        <Pressable
          key={collection.id}
          accessibilityRole="button"
          accessibilityLabel={`${collection.name}, ${collection.count}`}
          onPress={() => onOpen(collection.id)}
          style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          testID={`book-collection-${collection.id}`}
        >
          <StyledText variant="body" semibold numberOfLines={2}>
            {collection.name}
          </StyledText>
          <StyledText variant="meta" secondary numberOfLines={1}>
            {collection.count}
          </StyledText>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('book.collections.create')}
        onPress={onCreate}
        style={({ pressed }) => [styles.tile, styles.create, pressed && styles.pressed]}
        testID="book-collection-create"
      >
        <StyledText variant="body" accent numberOfLines={2}>
          {t('book.collections.create')}
        </StyledText>
      </Pressable>
    </ScrollView>
  );
};
