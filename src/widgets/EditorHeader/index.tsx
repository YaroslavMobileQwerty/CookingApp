import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EDITOR_STEPS } from '~/domain/recipe/draft';
import { IconButton } from '~/shared/ui/components/IconButton';
import { ProgressDots } from '~/shared/ui/components/ProgressDots';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { EditorHeaderProps } from './types';

// The top of E2–E4: «Назад», the editor step with its dots, and «×».
export const EditorHeader = ({ step, onClose, onBack }: EditorHeaderProps) => {
  const { t } = useTranslation();
  const index = EDITOR_STEPS.indexOf(step);

  return (
    <View style={styles.header}>
      <View style={styles.row}>
        {onBack ? (
          <IconButton
            icon="back"
            accessibilityLabel={t('common.a11y.back')}
            onPress={onBack}
            testID="editor-back"
          />
        ) : (
          <View style={styles.spacer} />
        )}
        <StyledText variant="caption" secondary accessibilityRole="header">
          {t(`editor.steps.${step}`)}
        </StyledText>
        <IconButton
          icon="close"
          accessibilityLabel={t('common.a11y.close')}
          onPress={onClose}
          testID="editor-close"
        />
      </View>
      <ProgressDots
        total={EDITOR_STEPS.length}
        current={index}
        accessibilityLabel={t('editor.progress', {
          current: index + 1,
          total: EDITOR_STEPS.length,
        })}
      />
    </View>
  );
};
