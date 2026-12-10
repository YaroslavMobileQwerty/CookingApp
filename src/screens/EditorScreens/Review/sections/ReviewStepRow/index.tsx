import { View } from 'react-native';

import { StepNumber } from '~/shared/ui/components/StepNumber';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ReviewStepRowProps } from './types';
import { UnsureValue } from './UnsureValue';

// E7 · one step as the recipe prints it: number, title, cookware, timer. What the planner was
// unsure of stands in a dashed pill: the timer in its place, the rest under the title.
export const ReviewStepRow = ({
  number,
  title,
  track,
  duration,
  unsure,
  onValuePress,
  testID,
}: ReviewStepRowProps) => (
  <View style={styles.row} testID={testID}>
    <View style={styles.line}>
      <StepNumber value={number} />
      <View style={styles.text}>
        <StyledText variant="bodyLg" semibold>
          {title}
        </StyledText>
        {track && (
          <StyledText variant="caption" secondary>
            {track}
          </StyledText>
        )}
      </View>
      {duration &&
        (duration.isHighlighted ? (
          <UnsureValue
            text={duration.text}
            onPress={() => onValuePress('duration')}
            testID={`${testID}-duration`}
          />
        ) : (
          <StyledText variant="caption" semibold secondary testID={`${testID}-duration-text`}>
            {duration.text}
          </StyledText>
        ))}
    </View>
    {unsure.length > 0 && (
      <View style={styles.unsure}>
        {unsure.map(value => (
          <UnsureValue
            key={value.field}
            text={value.text}
            onPress={() => onValuePress(value.field)}
            testID={`${testID}-${value.field}`}
          />
        ))}
      </View>
    )}
  </View>
);
