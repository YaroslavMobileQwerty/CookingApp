import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { MoodChoice, MoodStepProps } from './types';

// C3 · крок 2 «Чого хочеться»: what to have and what to leave out. The restrictions from A3 are
// already on.
export const MoodStep = ({
  positive,
  negative,
  onTogglePositive,
  onToggleNegative,
}: MoodStepProps) => {
  const { t } = useTranslation();

  const renderGroup = (
    title: string,
    items: MoodChoice[],
    tone: 'accent' | 'ink',
    onToggle: (key: string) => void,
    testID: string,
  ) => (
    <View style={styles.group} testID={testID}>
      <StyledText variant="overline" secondary accessibilityRole="header">
        {title}
      </StyledText>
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
    </View>
  );

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      {renderGroup(
        t('discover.mood.positiveTitle'),
        positive,
        'accent',
        onTogglePositive,
        'discover-positive',
      )}
      {renderGroup(
        t('discover.mood.negativeTitle'),
        negative,
        'ink',
        onToggleNegative,
        'discover-negative',
      )}
    </ScrollView>
  );
};
