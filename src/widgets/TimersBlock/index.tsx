import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { TIMER_CARD_APPEAR_MS, TIMER_COLUMNS } from '~/domain/cooking/constants';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TimerCard } from '~/widgets/TimerCard';
import type { TimerItem } from '~/widgets/TimerCard/types';
import { TimerChip } from '~/widgets/TimerChip';

import styles from './styles';
import type { TimersBlockProps } from './types';

const rows = (timers: TimerItem[]): (TimerItem | null)[][] => {
  const result: (TimerItem | null)[][] = [];
  for (let index = 0; index < timers.length; index += TIMER_COLUMNS) {
    const row: (TimerItem | null)[] = timers.slice(index, index + TIMER_COLUMNS);
    while (row.length < TIMER_COLUMNS) row.push(null);
    result.push(row);
  }
  return result;
};

// A new card grows into place (F-cooking.md, «Поява картки таймера» 700 мс); with Reduce Motion
// it only fades.
const cardEntering = ZoomIn.duration(TIMER_CARD_APPEAR_MS).reduceMotion(ReduceMotion.System);
const chipEntering = FadeIn.reduceMotion(ReduceMotion.System);

// F2 · Блок таймерів: a dashed placeholder while empty; then a three-column grid of round cards
// (expanded) or «таблетки» (collapsed). The fourth timer starts the second row; all cells are one
// size whatever the count.
export const TimersBlock = ({
  timers,
  isExpanded,
  onTimerPress,
  onTimerLongPress,
  testID,
}: TimersBlockProps) => {
  const { t } = useTranslation();

  if (timers.length === 0) {
    return (
      <View style={styles.placeholder} testID={testID && `${testID}-empty`}>
        <StyledText variant="noteSm" secondary>
          {t('cooking.timers.empty')}
        </StyledText>
      </View>
    );
  }

  return (
    <View style={styles.block} testID={testID}>
      {rows(timers).map(row => (
        <View key={row.map(item => item?.stepId ?? '-').join()} style={styles.row}>
          {row.map((timer, index) =>
            timer ? (
              <Animated.View
                key={timer.stepId}
                entering={isExpanded ? cardEntering : chipEntering}
                style={styles.cell}
              >
                {isExpanded ? (
                  <TimerCard
                    timer={timer}
                    onPress={() => onTimerPress(timer)}
                    onLongPress={() => onTimerLongPress(timer)}
                    testID={`timer-card-${timer.stepId}`}
                  />
                ) : (
                  <TimerChip
                    timer={timer}
                    onPress={() => onTimerPress(timer)}
                    onLongPress={() => onTimerLongPress(timer)}
                    testID={`timer-chip-${timer.stepId}`}
                  />
                )}
              </Animated.View>
            ) : (
              <View key={`empty-${index}`} style={styles.cell} />
            ),
          )}
        </View>
      ))}
    </View>
  );
};
