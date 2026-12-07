import { View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { SwipeToDeleteProps } from './types';

// A row removed by a swipe to the left (E3 ingredient rows, E4 step cards). The screen shows the
// «Видалено» toast with «Скасувати»; the swipe itself does not ask.
export const SwipeToDelete = ({ children, onDelete, deleteLabel, testID }: SwipeToDeleteProps) => (
  <ReanimatedSwipeable
    friction={1}
    overshootRight={false}
    onSwipeableOpen={onDelete}
    renderRightActions={() => (
      <View style={styles.action}>
        <Icon name="trash" intent="onInverse" />
      </View>
    )}
    testID={testID}
  >
    <View
      style={styles.content}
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
