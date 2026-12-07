import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { NoIngredientsSheetProps } from './types';

export const NO_INGREDIENTS_SHEET = 'sheet_no_ingredients';

// E3 «Далі» with no ingredients: «Без інгредієнтів не вийде список покупок».
export const NoIngredientsSheet = ({
  isOpen,
  onAdd,
  onContinue,
  onDismiss,
}: NoIngredientsSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={NO_INGREDIENTS_SHEET} isOpen={isOpen} onDismiss={onDismiss}>
      <View style={styles.content} testID="no-ingredients-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.ingredients.emptyWarning')}
        </StyledText>
        <Button
          label={t('editor.ingredients.emptyAdd')}
          onPress={onAdd}
          testID="no-ingredients-add"
        />
        <Button
          label={t('editor.ingredients.emptyContinue')}
          variant="ghost"
          onPress={onContinue}
          testID="no-ingredients-continue"
        />
      </View>
    </BottomSheet>
  );
};
