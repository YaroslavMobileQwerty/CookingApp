import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ProductSuggestionsProps } from './types';

// The typed part of a name that starts with it, and the rest.
const splitMatch = (name: string, query: string): [string, string] => {
  const typed = query.trim();
  return typed.length > 0 && name.toLocaleLowerCase().startsWith(typed.toLocaleLowerCase())
    ? [name.slice(0, typed.length), name.slice(typed.length)]
    : ['', name];
};

// Products from the catalogue under a field as it is typed (E3 «Поле назви»): light-blue pills,
// the typed part in bold. Nothing is drawn when there is nothing to suggest.
export const ProductSuggestions = ({
  suggestions,
  onPick,
  query = '',
  testID,
}: ProductSuggestionsProps) => {
  const { theme } = useUnistyles();
  if (suggestions.length === 0) return null;
  return (
    <View style={styles.list} testID={testID}>
      {suggestions.map(suggestion => {
        const [typed, rest] = splitMatch(suggestion.name, query);
        return (
          <Pressable
            key={suggestion.id}
            accessibilityRole="button"
            accessibilityLabel={suggestion.name}
            onPress={() => onPick(suggestion)}
            hitSlop={theme.hitSlop.sm}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
            testID={testID ? `${testID}-${suggestion.id}` : undefined}
          >
            <StyledText variant="caption" accent numberOfLines={1}>
              {typed.length > 0 && (
                <StyledText variant="caption" accent bold>
                  {typed}
                </StyledText>
              )}
              {rest}
            </StyledText>
          </Pressable>
        );
      })}
    </View>
  );
};
