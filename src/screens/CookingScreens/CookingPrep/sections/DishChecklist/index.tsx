import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DottedRow } from '~/shared/ui/components/DottedRow';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { DishChecklistProps } from './types';

// F1 · one dish's part of the checklist: its title in its ink, its own servings, its ingredients
// and cookware to tick off, the amount at the end of a dotted leader (the approved F1 board).
export const DishChecklist = ({
  recipeId,
  title,
  ink,
  servings,
  canDecrease,
  canIncrease,
  rows,
  checked,
  onServings,
  onToggle,
}: DishChecklistProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.section} testID={`prep-checklist-${recipeId}`}>
      <View style={styles.head}>
        <View style={styles.title}>
          <StyledText variant="titleSm" ink={ink} numberOfLines={2} accessibilityRole="header">
            {title}
          </StyledText>
        </View>
        <Stepper
          value={String(servings)}
          caption={t('cooking.prep.servings', { count: servings })}
          onDecrease={() => onServings(-1)}
          onIncrease={() => onServings(1)}
          canDecrease={canDecrease}
          canIncrease={canIncrease}
          isInline
          testID={`prep-servings-${recipeId}`}
        />
      </View>
      {rows.map(row => (
        <DottedRow
          key={row.key}
          name={row.name}
          quantity={row.quantity}
          isChecked={checked.has(row.key)}
          onToggle={isChecked => onToggle(row, isChecked)}
          testID={`prep-item-${row.key}`}
        />
      ))}
    </View>
  );
};
