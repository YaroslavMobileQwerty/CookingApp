import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Checkbox } from '~/shared/ui/components/Checkbox';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { StepIngredientsSheetProps } from './types';

export const STEP_INGREDIENTS_SHEET = 'sheet_step_ingredients';

// E4 «Інгредієнти кроку»: the recipe's ingredients with ticks.
export const StepIngredientsSheet = ({
  isOpen,
  ingredients,
  selected,
  onToggle,
  onDismiss,
}: StepIngredientsSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={STEP_INGREDIENTS_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="step-ingredients-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.stepsScreen.ingredients')}
        </StyledText>
        {ingredients.length === 0 && (
          <StyledText variant="body" secondary>
            {t('editor.stepsScreen.noIngredients')}
          </StyledText>
        )}
        <View style={styles.options}>
          {ingredients.map(ingredient => (
            <Checkbox
              key={ingredient.id}
              label={ingredient.name}
              isChecked={selected.includes(ingredient.id)}
              onToggle={isChecked => onToggle(ingredient.id, isChecked)}
              testID={`step-ingredient-${ingredient.id}`}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
};
