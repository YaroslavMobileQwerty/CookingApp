import { Pressable, View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { RecipeTitleProps } from './types';

// D1 · «Шапка»: where the recipe comes from, its handwritten title, time and difficulty.
export const RecipeTitle = ({
  title,
  attribution,
  onAttributionPress,
  originalTitle,
  meta,
}: RecipeTitleProps) => (
  <View style={styles.block}>
    {attribution &&
      (onAttributionPress ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={attribution}
          onPress={onAttributionPress}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          testID="recipe-attribution"
        >
          <StyledText variant="meta" accent>
            {attribution}
          </StyledText>
        </Pressable>
      ) : (
        <StyledText variant="meta" secondary testID="recipe-attribution">
          {attribution}
        </StyledText>
      ))}
    {originalTitle && (
      <StyledText variant="bodySm" secondary isStruckThrough testID="recipe-original-title">
        {originalTitle}
      </StyledText>
    )}
    <StyledText variant="titleXl" accent accessibilityRole="header" testID="recipe-title">
      {title}
    </StyledText>
    <StyledText variant="meta" secondary testID="recipe-meta">
      {meta}
    </StyledText>
  </View>
);
