import { View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { SwipeToDeleteProps } from './types';

// The action fills only the strip the row has left uncovered, so a see-through row never shows it.
// The outer view spans the row: the swipeable measures the action's width from it. The test mock
// of the swipeable passes no values, hence the optional one.
const DeleteAction = ({ translation }: { translation?: SharedValue<number> }) => {
  const revealed = useAnimatedStyle(() => ({ width: Math.max(0, -(translation?.value ?? 0)) }));
  return (
    <View style={styles.actionArea}>
      <Animated.View style={[styles.action, revealed]}>
        <Icon name="trash" intent="onInverse" />
      </Animated.View>
    </View>
  );
};

// A row removed by a swipe to the left (E3 ingredient rows, E4 step cards). The screen shows the
// «Видалено» toast with «Скасувати»; the swipe itself does not ask.
export const SwipeToDelete = ({
  children,
  onDelete,
  deleteLabel,
  isTransparent = false,
  testID,
}: SwipeToDeleteProps) => {
  const variantStyles = styles.useVariants({ isTransparent });
  return (
    <ReanimatedSwipeable
      friction={1}
      overshootRight={false}
      onSwipeableOpen={onDelete}
      renderRightActions={(_progress, translation) => <DeleteAction translation={translation} />}
      testID={testID}
    >
      <View
        style={variantStyles.content}
        accessibilityActions={[{ name: 'delete', label: deleteLabel }]}
        onAccessibilityAction={event => {
          if (event.nativeEvent.actionName === 'delete') onDelete();
        }}
        testID={testID ? `${testID}-content` : undefined}
      >
        {children}
      </View>
    </ReanimatedSwipeable>
  );
};
