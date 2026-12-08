import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { MoodChoice, MoodStepProps } from './types';

// C3 · крок 2 «Чого хочеться»: what to have and what to leave out. The restrictions from A3 are
// already on. `children` is «Свій варіант», under the chips of «Хочеться».
export const MoodStep = ({
  positive,
  negative,
  onTogglePositive,
  onToggleNegative,
  children,
}: MoodStepProps) => {
  const { t } = useTranslation();

  const renderChips = (
    items: MoodChoice[],
    tone: 'accent' | 'ink',
    onToggle: (key: string) => void,
  ) => (
    <View style={styles.chips}>
      {items.map(item => (
        <Chip
          key={item.key}
          label={item.label}
          tone={tone}
          isSelected={item.isSelected}
          onPress={() => onToggle(item.key)}
          testID={`discover-mood-${item.key}`}
        />
      ))}
    </View>
  );

  return (
    <View style={styles.root}>
      <View style={styles.group} testID="discover-positive">
        <StyledText variant="overline" secondary accessibilityRole="header">
          {t('discover.mood.positiveTitle')}
        </StyledText>
        {renderChips(positive, 'accent', onTogglePositive)}
        {children}
      </View>
      <View style={styles.group} testID="discover-negative">
        <StyledText variant="overline" secondary accessibilityRole="header">
          {t('discover.mood.negativeTitle')}
        </StyledText>
        {renderChips(negative, 'ink', onToggleNegative)}
      </View>
    </View>
  );
};
