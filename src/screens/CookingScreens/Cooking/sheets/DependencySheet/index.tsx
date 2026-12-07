import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { DependencySheetProps } from './types';

export const DEPENDENCY_SHEET = 'sheet_dependency_prompt';

// F2 · the step waits for a timer that is still going: stop it and go on, or let it run.
export const DependencySheet = ({
  isOpen,
  title,
  onStopTimer,
  onLetRun,
  onDismiss,
}: DependencySheetProps) => {
  const { t } = useTranslation();

  return (
    <BottomSheet code={DEPENDENCY_SHEET} isOpen={isOpen} onDismiss={onDismiss}>
      <View style={styles.content}>
        <StyledText variant="titleMd" accessibilityRole="header">
          {title}
        </StyledText>
        <View style={styles.actions}>
          <Button
            label={t('cooking.dependency.stop')}
            onPress={onStopTimer}
            testID="dependency-stop"
          />
          <Button
            label={t('cooking.dependency.letRun')}
            variant="secondary"
            onPress={onLetRun}
            testID="dependency-let-run"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
