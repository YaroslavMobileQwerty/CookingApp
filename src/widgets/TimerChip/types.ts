import type { TimerItem } from '~/widgets/TimerCard/types';

export interface TimerChipProps {
  timer: TimerItem;
  onPress: () => void;
  onLongPress?: () => void;
  // Smaller time line, for pills that sit three in a row inside a card (the B1 sample).
  compact?: boolean;
  testID?: string;
}
