import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';

import { PenFrame } from './PenFrame';
import { PenMark } from './PenMark';
import styles from './styles';
import type { PlanCardProps } from './types';

// J1 «Картка плану», variant «М · було і стало» (docs/06-interactions/J-system.md). The card is a
// radio: one plan is chosen at a time, the chosen one stands on a graphite shadow. The
// introductory offer is marked in pen like a notebook: the regular price struck out, an arrow, the
// new price circled and a handwritten note. Any other plan is one row: name, saving, price; the
// annual one has a year of weekly payments struck out in pen above its price.
export const PlanCard = ({
  title,
  price,
  priceNote,
  offerNote,
  regularPrice,
  caption,
  badge,
  isSelected,
  onSelect,
  testID,
}: PlanCardProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const isOffer = Boolean(offerNote);
  const variantStyles = styles.useVariants({ isSelected, isPressed, isOffer });

  const label = [title, badge, regularPrice, price, offerNote ?? priceNote, caption]
    .filter(Boolean)
    .join(', ');

  const radio = (
    <View style={variantStyles.circle}>{isSelected && <View style={variantStyles.dot} />}</View>
  );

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
      {isOffer ? (
        <>
          <View style={variantStyles.heading}>
            {radio}
            <StyledText variant="titleMd">{title}</StyledText>
          </View>
          <View style={variantStyles.offer}>
            {regularPrice && (
              <>
                <PenFrame mark="strike">
                  <StyledText variant="bodyLg" secondary>
                    {regularPrice}
                  </StyledText>
                </PenFrame>
                <PenMark kind="arrow" />
              </>
            )}
            <PenFrame mark="circle">
              <StyledText variant="titleXl" accent>
                {price}
              </StyledText>
            </PenFrame>
            <View style={variantStyles.offerNote}>
              <StyledText variant="noteLg" accent>
                {offerNote}
              </StyledText>
            </View>
          </View>
          {caption && (
            <StyledText variant="meta" secondary>
              {caption}
            </StyledText>
          )}
        </>
      ) : (
        <>
          {radio}
          <StyledText variant="titleMd">{title}</StyledText>
          <View style={variantStyles.badge}>
            {badge && (
              <StyledText variant="tag" accent>
                {badge}
              </StyledText>
            )}
          </View>
          <View style={variantStyles.prices}>
            {regularPrice && (
              <PenFrame mark="strike" testID={testID && `${testID}-regular`}>
                <StyledText variant="meta" secondary>
                  {regularPrice}
                </StyledText>
              </PenFrame>
            )}
            <StyledText variant="bodyLg" bold>
              {price}
            </StyledText>
            {priceNote && (
              <StyledText variant="micro" secondary>
                {priceNote}
              </StyledText>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
};
