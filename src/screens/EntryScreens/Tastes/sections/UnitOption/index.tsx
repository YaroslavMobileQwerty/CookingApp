import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { UnitOptionProps } from './types';

// One unit system as a radio card: name and example units.
export const UnitOption = ({ title, examples, isSelected, onSelect, testID }: UnitOptionProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isSelected, isPressed });

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${title}, ${examples}`}
      accessibilityState={{ selected: isSelected, checked: isSelected }}
      onPress={onSelect}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.card}
      testID={testID}
    >
      <View style={variantStyles.circle}>{isSelected && <View style={variantStyles.dot} />}</View>
      <View style={variantStyles.text}>
        <StyledText variant="bodyLg" bold>
          {title}
        </StyledText>
        <StyledText variant="meta" secondary>
          {examples}
        </StyledText>
      </View>
    </Pressable>
  );
};
