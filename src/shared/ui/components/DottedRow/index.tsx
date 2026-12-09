import { Pressable, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { CHECK_ICON_SIZE, CHECK_STROKE_WIDTH, LEADER_DOT_SPACING } from './styles';
import type { DottedRowProps } from './types';

const Leader = () => {
  const { theme } = useUnistyles();
  const stroke = theme.metrics.leaderStroke;

  return (
    <View style={styles.leader}>
      <Svg width="100%" height={stroke}>
        <Line
          x1={stroke / 2}
          y1={stroke / 2}
          x2="100%"
          y2={stroke / 2}
          stroke={theme.colors.fill.leader}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={[0, LEADER_DOT_SPACING]}
        />
      </Svg>
    </View>
  );
};

// «Яйця ········ 3 шт»: an ingredient and its amount joined by a dotted leader.
export const DottedRow = ({
  name,
  quantity,
  isChecked,
  onToggle,
  isHandwritten = false,
  testID,
}: DottedRowProps) => {
  const isChecklist = onToggle !== undefined;
  const isStruck = isChecked === true;
  const variant = isHandwritten ? 'note' : 'body';
  const isAccent = isHandwritten && !isStruck;

  // A row without an amount (cookware on F1) is named by its name alone.
  const label = quantity ? `${name}, ${quantity}` : name;

  const variantStyles = styles.useVariants({ isChecked: isStruck });

  const content = (
    <>
      {isChecklist && (
        <View style={variantStyles.box}>
          {isStruck && (
            <Icon
              name="check"
              size={CHECK_ICON_SIZE}
              strokeWidth={CHECK_STROKE_WIDTH}
              intent="onAccent"
            />
          )}
        </View>
      )}
      <View style={variantStyles.name}>
        <StyledText
          variant={variant}
          secondary={isStruck}
          accent={isAccent}
          isStruckThrough={isStruck}
          isLifted={isChecklist}
        >
          {name}
        </StyledText>
      </View>
      <Leader />
      <StyledText
        variant={variant}
        semibold={!isHandwritten}
        secondary={isStruck}
        accent={isAccent}
        isStruckThrough={isStruck}
        isLifted={isChecklist}
      >
        {quantity}
      </StyledText>
    </>
  );

  if (!isChecklist) {
    return (
      <View style={variantStyles.row} accessible accessibilityLabel={label} testID={testID}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: isStruck }}
      onPress={() => onToggle(!isStruck)}
      style={variantStyles.row}
      testID={testID}
    >
      {content}
    </Pressable>
  );
};
