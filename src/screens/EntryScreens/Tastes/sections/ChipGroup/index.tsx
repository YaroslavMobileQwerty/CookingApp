import { View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ChipGroupProps } from './types';

// An overline title over a wrapping row of multi-select chips.
export const ChipGroup = ({
  title,
  items,
  onToggle,
  tone = 'accent',
  children,
  testID,
}: ChipGroupProps) => (
  <View style={styles.group} testID={testID}>
    <StyledText variant="overline" secondary accessibilityRole="header">
      {title}
    </StyledText>
    <View style={styles.chips}>
      {items.map(item => (
        <Chip
          key={item.key}
          label={item.label}
          isSelected={item.isSelected}
          tone={tone}
          onPress={() => onToggle(item.key)}
          testID={`chip-${item.key}`}
        />
      ))}
      {children}
    </View>
  </View>
);
