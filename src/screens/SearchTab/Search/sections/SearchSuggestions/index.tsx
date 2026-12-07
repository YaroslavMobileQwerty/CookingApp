import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { SearchSuggestionsProps } from './types';

// C1 · «Введення»: recipe titles first, then product names. A tap sends the suggestion as the query.
export const SearchSuggestions = ({ suggestions, onPick }: SearchSuggestionsProps) => {
  const { theme } = useUnistyles();
  return (
    <View style={styles.list} testID="search-suggestions">
      {suggestions.map((suggestion, position) => (
        <Pressable
          key={`${suggestion.kind}-${suggestion.text}`}
          accessibilityRole="button"
          accessibilityLabel={suggestion.text}
          onPress={() => onPick(suggestion, position)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          testID={`search-suggestion-${position}`}
        >
          <Icon
            name={suggestion.kind === 'recipe' ? 'search' : 'cart'}
            size={theme.metrics.iconButtonSmGlyph}
            intent="secondary"
          />
          <View style={styles.text}>
            <StyledText variant="body" numberOfLines={1}>
              {suggestion.text}
            </StyledText>
          </View>
        </Pressable>
      ))}
    </View>
  );
};
