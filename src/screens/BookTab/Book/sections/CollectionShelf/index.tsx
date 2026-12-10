import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { CollectionShelfProps } from './types';

const ICON_SHARE = 0.6;

// H1 «Колекція» on the shelf (variant В, 08.12.2026): a card with the cover, the name and how
// many recipes it holds. The shelf scrolls sideways; the screen leaves it out when there are no
// collections.
export const CollectionShelf = ({ collections, onOpen }: CollectionShelfProps) => {
  const { theme } = useUnistyles();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.shelf}
      contentContainerStyle={styles.content}
      testID="book-shelf"
    >
      {collections.map(collection => (
        <Pressable
          key={collection.id}
          accessibilityRole="button"
          accessibilityLabel={`${collection.name}, ${collection.count}`}
          onPress={() => onOpen(collection.id)}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          testID={`book-collection-${collection.id}`}
        >
          <View style={styles.cover}>
            <RecipePhoto
              path={collection.coverPhoto}
              isThumb
              accessibilityLabel={collection.name}
              fallback={
                <ProcessIcon
                  process={collection.process}
                  size={theme.metrics.collectionCardCover * ICON_SHARE}
                />
              }
            />
          </View>
          <View style={styles.lines}>
            <StyledText variant="caption" bold numberOfLines={1}>
              {collection.name}
            </StyledText>
            <StyledText variant="micro" secondary numberOfLines={1}>
              {collection.count}
            </StyledText>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
};
