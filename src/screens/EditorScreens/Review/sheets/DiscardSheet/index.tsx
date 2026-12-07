import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { DiscardSheetProps } from './types';

export const DISCARD_SHEET = 'sheet_review_discard';

// E7 «×»: «Відкинути рецепт?».
export const DiscardSheet = ({ isOpen, onDiscard, onDismiss }: DiscardSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={DISCARD_SHEET} isOpen={isOpen} onDismiss={onDismiss}>
      <View style={styles.content} testID="discard-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.review.discardTitle')}
        </StyledText>
        <Button
          label={t('editor.review.discard')}
          variant="danger"
          onPress={onDiscard}
          testID="discard-confirm"
        />
        <Button
          label={t('editor.close.cancelDelete')}
          variant="ghost"
          onPress={onDismiss}
          testID="discard-cancel"
        />
      </View>
    </BottomSheet>
  );
};
