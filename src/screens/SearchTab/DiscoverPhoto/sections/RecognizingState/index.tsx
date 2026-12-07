import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';

import styles from './styles';
import type { RecognizingStateProps } from './types';

// C4 · «розпізнаємо (анімація)»: a simmering pot (still with Reduce Motion) and «Скасувати».
export const RecognizingState = ({ onCancel }: RecognizingStateProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  return (
    <View style={styles.root} testID="discover-photo-recognizing">
      <ProcessAnimation process="pot" state="running" size={theme.metrics.stepIconGlyph} />
      <StyledText variant="titleMd" accessibilityRole="header" isCentered>
        {t('discover.photo.recognizing')}
      </StyledText>
      <Button
        label={t('common.cancel')}
        variant="secondary"
        size="md"
        onPress={onCancel}
        testID="discover-photo-cancel"
      />
    </View>
  );
};
