import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { RecipePlanTimelineProps } from './types';

// The plan as lanes, one per cookware or zone of each dish (F5 «Шкала», later E4 and E7). Bars
// sit where the planner puts them; done ones fade.
export const RecipePlanTimeline = ({ rows, totalSec, testID }: RecipePlanTimelineProps) => {
  const total = Math.max(1, totalSec);
  return (
    <View style={styles.rows} testID={testID}>
      {rows.map(row => (
        <View key={row.id} style={styles.row}>
          <StyledText variant="meta" ink={row.ink} numberOfLines={1}>
            {row.label}
          </StyledText>
          <View style={styles.lane}>
            {row.bars.map(bar => (
              <View
                key={bar.id}
                style={styles.bar(
                  row.ink,
                  (bar.startSec / total) * 100,
                  (Math.max(bar.endSec - bar.startSec, 1) / total) * 100,
                  bar.isDone,
                )}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
};
