import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { DishStripProps } from './types';

// F1 · «Смужка страв»: the session's dishes in their inks, «×» on each when there are several,
// and «Додати ще страву» up to three.
export const DishStrip = ({ dishes, canAdd, onAdd, onRemove }: DishStripProps) => {
  const { t } = useTranslation();
  const canRemove = dishes.length > 1;

  return (
    <View style={styles.strip}>
      {dishes.map(dish => (
        <View
          key={dish.recipeId}
          style={[styles.dish(dish.ink), !canRemove && styles.dishAlone]}
          testID={`prep-dish-${dish.recipeId}`}
        >
          <StyledText variant="body" ink={dish.ink} numberOfLines={1}>
            {dish.title}
          </StyledText>
          {canRemove && (
            <IconButton
              icon="close"
              size="sm"
              accessibilityLabel={t('cooking.prep.removeDish', { title: dish.title })}
              onPress={() => onRemove(dish.recipeId)}
              testID={`prep-remove-${dish.recipeId}`}
            />
          )}
        </View>
      ))}
      {canAdd && (
        <Pressable
          accessibilityRole="button"
          onPress={onAdd}
          style={styles.add}
          testID="prep-add-dish"
        >
          <StyledText variant="body" accent>
            {t('cooking.prep.addDish')}
          </StyledText>
        </Pressable>
      )}
    </View>
  );
};
