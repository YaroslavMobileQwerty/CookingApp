import { type ReactNode, useLayoutEffect } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { timing } from '~/shared/ui/motion';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { SortableListProps } from './types';

// The top of a row in a given order, from the measured heights.
const topOf = (order: readonly string[], key: string, heights: Record<string, number>): number => {
  'worklet';
  let top = 0;
  for (const item of order) {
    if (item === key) return top;
    top += heights[item] ?? 0;
  }
  return top;
};

// Where the dragged row lands: the slot its centre is over among the other rows.
const reorderFor = (
  order: readonly string[],
  key: string,
  centre: number,
  heights: Record<string, number>,
): string[] => {
  'worklet';
  const others = order.filter(item => item !== key);
  let top = 0;
  let index = others.length;
  for (let position = 0; position < others.length; position += 1) {
    const height = heights[others[position] ?? ''] ?? 0;
    if (centre < top + height / 2) {
      index = position;
      break;
    }
    top += height;
  }
  return [...others.slice(0, index), key, ...others.slice(index)];
};

interface DragState {
  base: SharedValue<string[]>;
  order: SharedValue<string[]>;
  active: SharedValue<string | null>;
  drag: SharedValue<number>;
  heights: SharedValue<Record<string, number>>;
}

interface RowProps {
  rowKey: string;
  state: DragState;
  isFixed: boolean;
  label: string;
  moveUpLabel: string;
  moveDownLabel: string;
  onDrop: (order: string[]) => void;
  onMove: (key: string, by: -1 | 1) => void;
  render: (handle: ReactNode) => ReactNode;
}

const Row = ({
  rowKey,
  state,
  isFixed,
  label,
  moveUpLabel,
  moveDownLabel,
  onDrop,
  onMove,
  render,
}: RowProps) => {
  const { base, order, active, drag, heights } = state;

  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      active.set(rowKey);
      drag.set(0);
    },
    onUpdate: event => {
      'worklet';
      drag.set(event.translationY);
      const height = heights.value[rowKey] ?? 0;
      const centre = topOf(base.value, rowKey, heights.value) + event.translationY + height / 2;
      const next = reorderFor(order.value, rowKey, centre, heights.value);
      if (next.join('|') !== order.value.join('|')) order.set(next);
    },
    onDeactivate: () => {
      'worklet';
      const target =
        topOf(order.value, rowKey, heights.value) - topOf(base.value, rowKey, heights.value);
      const dropped = order.value;
      drag.set(
        withTiming(target, timing.fast, () => {
          scheduleOnRN(onDrop, dropped);
        }),
      );
    },
  });

  const animatedStyle = useAnimatedStyle(() => {
    if (active.value === null) return { transform: [{ translateY: 0 }], zIndex: 0 };
    if (active.value === rowKey) return { transform: [{ translateY: drag.value }], zIndex: 1 };
    const offset =
      topOf(order.value, rowKey, heights.value) - topOf(base.value, rowKey, heights.value);
    return { transform: [{ translateY: withTiming(offset, timing.fast) }], zIndex: 0 };
  });

  const measure = (event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    heights.set({ ...heights.value, [rowKey]: height });
  };

  const handle = isFixed ? null : (
    <GestureDetector gesture={pan}>
      <View
        style={styles.handle}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityActions={[
          { name: 'decrement', label: moveDownLabel },
          { name: 'increment', label: moveUpLabel },
        ]}
        onAccessibilityAction={event =>
          onMove(rowKey, event.nativeEvent.actionName === 'increment' ? -1 : 1)
        }
        testID={`drag-${rowKey}`}
      >
        <Icon name="drag" intent="secondary" />
      </View>
    </GestureDetector>
  );

  return (
    <Animated.View style={[styles.row, animatedStyle]} onLayout={measure}>
      {render(handle)}
    </Animated.View>
  );
};

// A column of rows reordered by their handles (E3 ingredients and headings, E4 step cards). The
// dragged row follows the finger and the others make room; the new order is reported once it
// lands. Screen readers move a row one place at a time instead.
export const SortableList = <TItem,>({
  items,
  keyOf,
  isFixed,
  renderItem,
  handleLabel,
  moveUpLabel,
  moveDownLabel,
  onReorder,
  testID,
}: SortableListProps<TItem>) => {
  const keys = items.map(keyOf);
  const signature = keys.join('|');
  const base = useSharedValue<string[]>(keys);
  const order = useSharedValue<string[]>(keys);
  const active = useSharedValue<string | null>(null);
  const drag = useSharedValue(0);
  const heights = useSharedValue<Record<string, number>>({});

  // A new order from the parent is the resting state: nothing is dragged and nothing is offset.
  useLayoutEffect(() => {
    const next = signature.length > 0 ? signature.split('|') : [];
    base.set(next);
    order.set(next);
    active.set(null);
    drag.set(0);
  }, [signature, base, order, active, drag]);

  const byKey = new Map(items.map(item => [keyOf(item), item] as const));

  const commit = (nextKeys: string[]) => {
    const next = nextKeys.flatMap(key => {
      const item = byKey.get(key);
      return item === undefined ? [] : [item];
    });
    if (nextKeys.join('|') === signature) {
      active.set(null);
      drag.set(0);
      return;
    }
    onReorder(next);
  };

  const move = (key: string, by: -1 | 1) => {
    const index = keys.indexOf(key);
    const target = index + by;
    if (index < 0 || target < 0 || target >= keys.length) return;
    const next = [...keys];
    next.splice(index, 1);
    next.splice(target, 0, key);
    commit(next);
  };

  const state: DragState = { base, order, active, drag, heights };

  return (
    <View testID={testID}>
      {items.map(item => {
        const key = keyOf(item);
        return (
          <Row
            key={key}
            rowKey={key}
            state={state}
            isFixed={isFixed?.(item) ?? false}
            label={handleLabel(item)}
            moveUpLabel={moveUpLabel}
            moveDownLabel={moveDownLabel}
            onDrop={commit}
            onMove={move}
            render={handle => renderItem(item, handle)}
          />
        );
      })}
    </View>
  );
};
