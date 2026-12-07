import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { CHECK_ICON_SIZE, CHECK_STROKE_WIDTH } from './styles';
import type { ShoppingRowProps } from './types';

// G1 · one row: the circle marks it bought, the name opens G3, «з рецепта …» opens the recipe.
export const ShoppingRow = ({
  id,
  name,
  quantity,
  note,
  sourceLabel,
  isChecked,
  isHighlighted,
  onToggle,
  onOpen,
  onSources,
}: ShoppingRowProps) => {
  const { t } = useTranslation();
  const variants = styles.useVariants({ isChecked, isHighlighted });
  const label = quantity ? t('shopping.itemLabel', { name, quantity }) : name;

  return (
    <View style={variants.row} testID={`shopping-row-${id}`}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked: isChecked }}
        onPress={onToggle}
        style={({ pressed }) => [variants.check, pressed && styles.pressed]}
        testID={`shopping-check-${id}`}
      >
        <View style={variants.circle}>
          {isChecked && (
            <Icon
              name="check"
              size={CHECK_ICON_SIZE}
              strokeWidth={CHECK_STROKE_WIDTH}
              intent="onAccent"
            />
          )}
        </View>
      </Pressable>
      <View style={styles.body}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={t('shopping.a11y.openItem')}
          onPress={onOpen}
          style={({ pressed }) => [styles.open, pressed && styles.pressed]}
          testID={`shopping-open-${id}`}
        >
          <View style={styles.line}>
            <View style={styles.name}>
              <StyledText variant="body" secondary={isChecked} isStruckThrough={isChecked}>
                {name}
              </StyledText>
            </View>
            {quantity && (
              <StyledText variant="body" semibold secondary={isChecked} isStruckThrough={isChecked}>
                {quantity}
              </StyledText>
            )}
          </View>
          {note && (
            <StyledText variant="note" accent testID={`shopping-note-${id}`}>
              {note}
            </StyledText>
          )}
        </Pressable>
        {sourceLabel && (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={sourceLabel}
            onPress={onSources}
            style={({ pressed }) => [styles.sources, pressed && styles.pressed]}
            testID={`shopping-sources-${id}`}
          >
            <StyledText variant="meta" secondary numberOfLines={2}>
              {sourceLabel}
            </StyledText>
          </Pressable>
        )}
      </View>
    </View>
  );
};
