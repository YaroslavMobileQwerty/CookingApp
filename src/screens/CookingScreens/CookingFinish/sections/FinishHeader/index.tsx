import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { timing } from '~/shared/ui/motion';

import styles from './styles';
import type { FinishHeaderProps } from './types';

// Where the badge starts its pop from; Reduce Motion shows it at full size at once.
const POP_FROM = 0.6;

// F7 · the celebration: the green check pops in, «Смачного!» and the total time.
export const FinishHeader = ({ summary }: FinishHeaderProps) => {
  const { t } = useTranslation();
  const { metrics } = useUnistyles().theme;
  const scale = useSharedValue(POP_FROM);

  useEffect(() => {
    scale.value = withTiming(1, timing.overshoot);
  }, [scale]);

  const badgeStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <View style={styles.header} testID="finish-header">
      <Animated.View style={[styles.badge, badgeStyle]}>
        <Icon name="check" size={metrics.finishBadgeGlyph} intent="onAccent" />
      </Animated.View>
      <StyledText variant="display" accent isCentered accessibilityRole="header">
        {t('cooking.finish.title')}
      </StyledText>
      <StyledText variant="caption" secondary isCentered>
        {summary}
      </StyledText>
    </View>
  );
};
