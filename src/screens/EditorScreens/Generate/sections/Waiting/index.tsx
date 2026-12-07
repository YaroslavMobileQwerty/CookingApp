import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';

import styles from './styles';
import type { WaitingProps } from './types';

// E6 · while the recipe is being written: a simmering pot (still with Reduce Motion) and «Скасувати».
export const Waiting = ({ onCancel }: WaitingProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  return (
    <View style={styles.root} testID="generate-waiting">
      <ProcessAnimation process="pot" state="running" size={theme.metrics.stepIconGlyph} />
      <StyledText variant="titleMd" accessibilityRole="header">
        {t('generate.waiting')}
      </StyledText>
      <Button
        label={t('common.cancel')}
        variant="secondary"
        size="md"
        onPress={onCancel}
        testID="generate-cancel"
      />
    </View>
  );
};
