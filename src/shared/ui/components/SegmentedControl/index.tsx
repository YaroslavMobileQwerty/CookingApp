import { Pressable, View } from 'react-native';

import { Badge } from '~/shared/ui/components/Badge';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { SegmentedControlProps, SegmentOption } from './types';

interface SegmentProps<TValue extends string> {
  option: SegmentOption<TValue>;
  isSelected: boolean;
  hasDivider: boolean;
  isAccent: boolean;
  onChange: (value: TValue) => void;
  testID?: string;
}

const Segment = <TValue extends string>({
  option,
  isSelected,
  hasDivider,
  isAccent,
  onChange,
  testID,
}: SegmentProps<TValue>) => {
  const variantStyles = styles.useVariants({ isSelected, hasDivider, isAccent });
  const badge = option.badge !== undefined && option.badge > 0 ? option.badge : undefined;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={badge === undefined ? option.label : `${option.label}, ${badge}`}
      accessibilityState={{ selected: isSelected, checked: isSelected }}
      onPress={() => onChange(option.value)}
      style={[
        variantStyles.segment,
        isSelected && (isAccent ? styles.selectedAccent : styles.selectedInk),
      ]}
      testID={testID}
    >
      <StyledText
        variant="caption"
        semibold
        onInverse={isSelected && !isAccent}
        onAccent={isSelected && isAccent}
        numberOfLines={1}
        isLifted
      >
        {option.label}
      </StyledText>
      {badge !== undefined && <Badge count={badge} testID={testID && `${testID}-badge`} />}
    </Pressable>
  );
};

// «Усі / Друзі / Моя книга»: one option is always selected. The accent tone is a pill with the
// chosen option in blue, without dividers (G1).
export const SegmentedControl = <TValue extends string>({
  options,
  selectedValue,
  onChange,
  tone = 'ink',
  testID,
}: SegmentedControlProps<TValue>) => {
  const isAccent = tone === 'accent';
  const variantStyles = styles.useVariants({ isAccent });

  return (
    <View style={variantStyles.control} accessibilityRole="radiogroup" testID={testID}>
      {options.map((option, index) => (
        <Segment
          key={option.value}
          option={option}
          isSelected={option.value === selectedValue}
          hasDivider={!isAccent && index > 0}
          isAccent={isAccent}
          onChange={onChange}
          testID={testID && `${testID}-${option.value}`}
        />
      ))}
    </View>
  );
};
