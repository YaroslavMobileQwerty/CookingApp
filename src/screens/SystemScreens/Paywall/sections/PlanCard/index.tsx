import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Tag } from '~/shared/ui/components/Tag';

import styles from './styles';
import type { PlanCardProps } from './types';

// J1 «Картка плану»: the plan on the left, the price crossed out above the charged price on the
// right. The card is a radio: one plan is chosen at a time.
export const PlanCard = ({
  title,
  caption,
  badge,
  regularPrice,
  chargedPrice,
  chargedNote,
  isSelected,
  onSelect,
  testID,
}: PlanCardProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isSelected, isPressed });

  const label = [title, badge, caption, regularPrice, chargedPrice, chargedNote]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected, checked: isSelected }}
      onPress={onSelect}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.card}
      testID={testID}
    >
      <View style={variantStyles.circle}>{isSelected && <View style={variantStyles.dot} />}</View>
      <View style={variantStyles.plan}>
        <StyledText variant="titleSm">{title}</StyledText>
        {badge && <Tag label={badge} />}
        {caption && (
          <StyledText variant="meta" secondary>
            {caption}
          </StyledText>
        )}
      </View>
      <View style={variantStyles.prices}>
        {regularPrice && (
          <StyledText variant="meta" secondary isStruckThrough>
            {regularPrice}
          </StyledText>
        )}
        <StyledText variant="bodyLg" bold>
          {chargedPrice}
        </StyledText>
        <StyledText variant="micro" secondary>
          {chargedNote}
        </StyledText>
      </View>
    </Pressable>
  );
};
