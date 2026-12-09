import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { DishStripProps } from './types';

// F1 · «Смужка страв» (the approved F1 board): the session's dishes as chips filled with their
// inks, «×» on each when there are several. A dish is added with the «+» of the screen.
export const DishStrip = ({ dishes, onRemove }: DishStripProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const canRemove = dishes.length > 1;

  return (
    <View style={styles.strip}>
      {dishes.map(dish => (
        <View
          key={dish.recipeId}
          style={[styles.dish(dish.ink), !canRemove && styles.dishAlone]}
          testID={`prep-dish-${dish.recipeId}`}
        >
          <View style={styles.title}>
            <StyledText variant="buttonSm" onAccent numberOfLines={1} isLifted>
              {dish.title}
            </StyledText>
          </View>
          {canRemove && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('cooking.prep.removeDish', { title: dish.title })}
              onPress={() => onRemove(dish.recipeId)}
              hitSlop={theme.hitSlop.sm}
              style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
              testID={`prep-remove-${dish.recipeId}`}
            >
              <Icon name="close" size={theme.metrics.iconButtonSmGlyph} intent="onAccent" />
            </Pressable>
          )}
        </View>
      ))}
    </View>
  );
};
