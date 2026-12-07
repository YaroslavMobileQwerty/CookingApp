import { Pressable, View } from 'react-native';

import { Badge } from '~/shared/ui/components/Badge';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { SegmentedControlProps, SegmentOption } from './types';

interface SegmentProps<TValue extends string> {
  option: SegmentOption<TValue>;
  isSelected: boolean;
  hasDivider: boolean;
  onChange: (value: TValue) => void;
  testID?: string;
}

const Segment = <TValue extends string>({
  option,
  isSelected,
  hasDivider,
  onChange,
  testID,
}: SegmentProps<TValue>) => {
  const variantStyles = styles.useVariants({ isSelected, hasDivider });
  const badge = option.badge !== undefined && option.badge > 0 ? option.badge : undefined;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={badge === undefined ? option.label : `${option.label}, ${badge}`}
      accessibilityState={{ selected: isSelected, checked: isSelected }}
      onPress={() => onChange(option.value)}
      style={variantStyles.segment}
      testID={testID}
    >
      <StyledText variant="caption" semibold onInverse={isSelected} numberOfLines={1} isLifted>
        {option.label}
      </StyledText>
      {badge !== undefined && <Badge count={badge} testID={testID && `${testID}-badge`} />}
    </Pressable>
  );
};

// «Усі / Друзі / Моя книга»: one option is always selected.
export const SegmentedControl = <TValue extends string>({
  options,
  selectedValue,
  onChange,
  testID,
}: SegmentedControlProps<TValue>) => (
  <View style={styles.control} accessibilityRole="radiogroup" testID={testID}>
    {options.map((option, index) => (
      <Segment
        key={option.value}
        option={option}
        isSelected={option.value === selectedValue}
        hasDivider={index > 0}
        onChange={onChange}
        testID={testID && `${testID}-${option.value}`}
      />
    ))}
  </View>
);
