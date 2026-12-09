import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { CHECK_ICON_SIZE, CHECK_STROKE_WIDTH, CHIP_ICON_SIZE } from './styles';
import type { ChipProps, SelectChipProps } from './types';

const SelectChip = ({
  label,
  isSelected,
  onPress,
  tone = 'accent',
  isDisabled = false,
  isRemovable = false,
  isAction = false,
  icon,
  leading,
  accessibilityLabel,
  testID,
}: SelectChipProps) => {
  const hasGlyph = Boolean(icon || leading);
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const isFilled = isSelected && tone !== 'outline';
  const isOutlined = isSelected && tone === 'outline';

  const variantStyles = styles.useVariants({
    isSelected,
    tone,
    isPressed: isPressed && !isDisabled,
    isDisabled,
  });

  return (
    <Pressable
      accessibilityRole={isRemovable || isAction ? 'button' : 'checkbox'}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={
        isRemovable || isAction
          ? { disabled: isDisabled }
          : { checked: isSelected, disabled: isDisabled }
      }
      disabled={isDisabled}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.select}
      testID={testID}
    >
      {leading ??
        (icon ? (
          <Icon
            name={icon}
            size={CHIP_ICON_SIZE}
            intent={isFilled ? 'onAccent' : isOutlined ? 'accent' : 'primary'}
          />
        ) : (
          isFilled &&
          !isRemovable && (
            <Icon
              name="check"
              size={CHECK_ICON_SIZE}
              strokeWidth={CHECK_STROKE_WIDTH}
              intent="onAccent"
            />
          )
        ))}
      <StyledText
        variant="caption"
        semibold={hasGlyph}
        onAccent={isFilled}
        accent={isOutlined}
        numberOfLines={1}
        isLifted
      >
        {label}
      </StyledText>
      {isRemovable && (
        <Icon
          name="close"
          size={CHECK_ICON_SIZE}
          strokeWidth={CHECK_STROKE_WIDTH}
          intent={isSelected ? 'onAccent' : 'primary'}
        />
      )}
    </Pressable>
  );
};

export const Chip = (props: ChipProps) => {
  if (props.variant === 'dashed') {
    return (
      <View style={styles.dashed} testID={props.testID}>
        <StyledText variant="caption" isLifted>
          {props.label}
        </StyledText>
      </View>
    );
  }
  return <SelectChip {...props} />;
};
