import { Pressable, View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { RadioProps } from './types';

export const Radio = ({ isSelected, onSelect, label, isDisabled = false, testID }: RadioProps) => {
  const variantStyles = styles.useVariants({ isDisabled });

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected, checked: isSelected, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onSelect}
      style={variantStyles.row}
      testID={testID}
    >
      <View style={variantStyles.circle}>{isSelected && <View style={variantStyles.dot} />}</View>
      <View style={variantStyles.label}>
        <StyledText variant="body" isLifted>
          {label}
        </StyledText>
      </View>
    </Pressable>
  );
};
