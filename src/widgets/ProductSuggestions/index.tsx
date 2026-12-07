import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { ProductSuggestionsProps } from './types';

// Products from the catalogue under a field as it is typed (E3 «Поле назви», G1 «Поле
// «Додати»»). Nothing is drawn when there is nothing to suggest.
export const ProductSuggestions = ({ suggestions, onPick, testID }: ProductSuggestionsProps) => {
  const { theme } = useUnistyles();
  if (suggestions.length === 0) return null;
  return (
    <View style={styles.list} testID={testID}>
      {suggestions.map(suggestion => (
        <Pressable
          key={suggestion.id}
          accessibilityRole="button"
          accessibilityLabel={suggestion.name}
          onPress={() => onPick(suggestion)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          testID={testID ? `${testID}-${suggestion.id}` : undefined}
        >
          <Icon name="cart" size={theme.metrics.iconButtonSmGlyph} intent="secondary" />
          <View style={styles.text}>
            <StyledText variant="body" numberOfLines={1}>
              {suggestion.name}
            </StyledText>
          </View>
        </Pressable>
      ))}
    </View>
  );
};
