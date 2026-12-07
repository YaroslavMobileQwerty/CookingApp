import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { NotebookCloseSheetProps } from './types';

export const NOTEBOOK_CLOSE_SHEET = 'sheet_notebook_close';

// E8 «×» with unsaved edits: «Зберегти», «Відкинути правки», «Продовжити».
export const NotebookCloseSheet = ({ isOpen, onChoice }: NotebookCloseSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={NOTEBOOK_CLOSE_SHEET} isOpen={isOpen} onDismiss={() => onChoice('continue')}>
      <View style={styles.content} testID="notebook-close-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('notebook.close.title')}
        </StyledText>
        <Button
          label={t('notebook.close.save')}
          onPress={() => onChoice('save')}
          testID="notebook-close-save"
        />
        <Button
          label={t('notebook.close.discard')}
          variant="danger"
          onPress={() => onChoice('discard')}
          testID="notebook-close-discard"
        />
        <Button
          label={t('notebook.close.continue')}
          variant="ghost"
          onPress={() => onChoice('continue')}
          testID="notebook-close-continue"
        />
      </View>
    </BottomSheet>
  );
};
