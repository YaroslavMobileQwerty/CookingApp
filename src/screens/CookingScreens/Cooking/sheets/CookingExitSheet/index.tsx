import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CookingExitSheetProps } from './types';

export const COOKING_EXIT_SHEET = 'sheet_cooking_exit';

// F6 · Вихід: two actions and «×» instead of a third button (decision of 05.12.2026).
export const CookingExitSheet = ({
  isOpen,
  timersRunning,
  onMinimize,
  onFinish,
  onDismiss,
}: CookingExitSheetProps) => {
  const { t } = useTranslation();

  return (
    <BottomSheet code={COOKING_EXIT_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="cooking-exit-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('cooking.exit.title')}
        </StyledText>
        <StyledText variant="body" secondary>
          {timersRunning > 0
            ? t('cooking.exit.timersRunning', { count: timersRunning })
            : t('cooking.exit.noTimers')}
        </StyledText>
        <View style={styles.actions}>
          <Button label={t('cooking.exit.minimize')} onPress={onMinimize} testID="exit-minimize" />
          <Button
            label={t('cooking.exit.finish')}
            variant="secondary"
            onPress={onFinish}
            testID="exit-finish"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
