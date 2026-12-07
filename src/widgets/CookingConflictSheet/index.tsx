import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CookingConflictSheetProps } from './types';

export const COOKING_CONFLICT_SHEET = 'sheet_cooking_conflict';

// D1 · «Почати готувати» and F1 · «Поїхали», коли готується інший рецепт: back to that cooking, or
// end it (after the same confirmation as F6) and go on with this one. There is one cooking session
// at a time. The parent gives a new `key` per opening, so the sheet starts on the choice.
export const CookingConflictSheet = ({
  isOpen,
  activeTitle,
  onReturn,
  onReplace,
  onDismiss,
}: CookingConflictSheetProps) => {
  const { t } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <BottomSheet code={COOKING_CONFLICT_SHEET} isOpen={isOpen} onDismiss={onDismiss}>
      {isConfirming ? (
        <View style={styles.content} testID="conflict-confirm">
          <StyledText variant="titleMd" accessibilityRole="header">
            {t('cooking.exit.confirmTitle')}
          </StyledText>
          <StyledText variant="body">{t('cooking.exit.confirmBody')}</StyledText>
          <View style={styles.actions}>
            <Button
              label={t('cooking.exit.confirm')}
              variant="danger"
              onPress={onReplace}
              testID="conflict-confirm-replace"
            />
            <Button
              label={t('cooking.exit.cancel')}
              variant="ghost"
              onPress={onDismiss}
              testID="conflict-confirm-cancel"
            />
          </View>
        </View>
      ) : (
        <View style={styles.content} testID="conflict-choose">
          <StyledText variant="titleMd" accessibilityRole="header">
            {t('recipe.conflict.title', { title: activeTitle })}
          </StyledText>
          <View style={styles.actions}>
            <Button
              label={t('recipe.conflict.return')}
              onPress={onReturn}
              testID="conflict-return"
            />
            <Button
              label={t('recipe.conflict.replace')}
              variant="secondary"
              onPress={() => setIsConfirming(true)}
              testID="conflict-replace"
            />
          </View>
        </View>
      )}
    </BottomSheet>
  );
};
