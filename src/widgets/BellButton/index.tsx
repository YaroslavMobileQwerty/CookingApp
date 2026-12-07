import { View } from 'react-native';

import { Badge } from '~/shared/ui/components/Badge';
import { IconButton } from '~/shared/ui/components/IconButton';

import styles from './styles';
import type { BellButtonProps } from './types';

// The bell of B1 and I1: opens I4, with a dot while something is unread.
export const BellButton = ({ hasUnread, label, unreadLabel, onPress, testID }: BellButtonProps) => (
  <View>
    <IconButton
      icon="bell"
      accessibilityLabel={hasUnread ? unreadLabel : label}
      onPress={onPress}
      testID={testID}
    />
    {hasUnread && (
      <View style={styles.dot} pointerEvents="none">
        <Badge testID={testID && `${testID}-dot`} />
      </View>
    )}
  </View>
);
