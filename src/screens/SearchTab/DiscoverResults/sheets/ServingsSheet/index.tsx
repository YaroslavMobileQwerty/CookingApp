import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { MAX_DISCOVER_SERVINGS, MIN_DISCOVER_SERVINGS } from '~/domain/discover/match';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ServingsSheetProps } from './types';

export const SERVINGS_SHEET = 'sheet_discover_servings';

// C5 · чип порцій: «−» / «+», from 1 to 12. The servings set what «Додати в покупки» adds.
export const ServingsSheet = ({ isOpen, servings, onChange, onDismiss }: ServingsSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={SERVINGS_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="discover-servings-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('discover.servings.title')}
        </StyledText>
        <View style={styles.stepper}>
          <Stepper
            value={`${servings}`}
            caption={t('discover.servings.unit', { count: servings })}
            onDecrease={() => onChange(servings - 1)}
            onIncrease={() => onChange(servings + 1)}
            canDecrease={servings > MIN_DISCOVER_SERVINGS}
            canIncrease={servings < MAX_DISCOVER_SERVINGS}
            testID="discover-servings"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
