import { Pressable, View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { CHECK_ICON_SIZE, CHECK_STROKE_WIDTH } from './styles';
import type { CheckboxProps } from './types';

export const Checkbox = ({
  isChecked,
  onToggle,
  label,
  isDisabled = false,
  testID,
}: CheckboxProps) => {
  const variantStyles = styles.useVariants({ isChecked, isDisabled });

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: isChecked, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={() => onToggle(!isChecked)}
      style={variantStyles.row}
      testID={testID}
    >
      <View style={variantStyles.box}>
        {isChecked && (
          <Icon
            name="check"
            size={CHECK_ICON_SIZE}
            strokeWidth={CHECK_STROKE_WIDTH}
            intent="onAccent"
          />
        )}
      </View>
      <View style={variantStyles.label}>
        <StyledText variant="body" isLifted>
          {label}
        </StyledText>
      </View>
    </Pressable>
  );
};
