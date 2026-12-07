import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Checkbox } from '~/shared/ui/components/Checkbox';

import styles from './styles';
import type { IngredientMenuSheetProps } from './types';

export const INGREDIENT_MENU_SHEET = 'sheet_ingredient_menu';

// E3 · the row menu: «Необов'язковий».
export const IngredientMenuSheet = ({
  isOpen,
  isOptional,
  onToggleOptional,
  onDismiss,
}: IngredientMenuSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={INGREDIENT_MENU_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="ingredient-menu-sheet">
        <Checkbox
          label={t('editor.ingredients.optionalToggle')}
          isChecked={isOptional}
          onToggle={onToggleOptional}
          testID="ingredient-optional"
        />
      </View>
    </BottomSheet>
  );
};
