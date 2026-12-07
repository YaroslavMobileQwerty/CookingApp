import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { EditorCloseSheetProps } from './types';

export const EDITOR_CLOSE_SHEET = 'sheet_editor_close';

// E2–E4 «×» (docs/06-interactions/E-create.md): save the draft and leave, delete it after a
// confirmation, or go on writing.
export const EditorCloseSheet = ({ isOpen, onChoice }: EditorCloseSheetProps) => {
  const { t } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);

  const [wasOpen, setWasOpen] = useState(isOpen);

  // Every opening starts from the beginning.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) setIsConfirming(false);
  }

  return (
    <BottomSheet code={EDITOR_CLOSE_SHEET} isOpen={isOpen} onDismiss={() => onChoice('continue')}>
      <View style={styles.content} testID="editor-close-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {isConfirming ? t('editor.close.confirmTitle') : t('editor.close.title')}
        </StyledText>
        {isConfirming ? (
          <>
            <Button
              label={t('editor.close.confirmDelete')}
              variant="danger"
              onPress={() => onChoice('discard')}
              testID="editor-close-confirm"
            />
            <Button
              label={t('editor.close.cancelDelete')}
              variant="ghost"
              onPress={() => setIsConfirming(false)}
              testID="editor-close-cancel"
            />
          </>
        ) : (
          <>
            <Button
              label={t('editor.close.save')}
              onPress={() => onChoice('save')}
              testID="editor-close-save"
            />
            <Button
              label={t('editor.close.delete')}
              variant="secondary"
              onPress={() => setIsConfirming(true)}
              testID="editor-close-delete"
            />
            <Button
              label={t('editor.close.continue')}
              variant="ghost"
              onPress={() => onChoice('continue')}
              testID="editor-close-continue"
            />
          </>
        )}
      </View>
    </BottomSheet>
  );
};
