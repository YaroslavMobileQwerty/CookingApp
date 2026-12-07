import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { FinalPageProps } from './types';

// F2 · the last page «Смачного!»: finish cooking, or add a note first.
export const FinalPage = ({ height, onFinish, onNote }: FinalPageProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.page(height)} testID="final-page">
      <StyledText variant="display" accent isCentered accessibilityRole="header">
        {t('cooking.final.title')}
      </StyledText>
      <View style={styles.actions}>
        <Button label={t('cooking.final.finish')} onPress={onFinish} testID="final-finish" />
        <Button
          label={t('cooking.final.note')}
          variant="secondary"
          icon="pen"
          onPress={onNote}
          testID="final-note"
        />
      </View>
    </View>
  );
};
