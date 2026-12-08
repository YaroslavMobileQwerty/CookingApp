import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { timing, useReduceMotion } from '~/shared/ui/motion';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';

import styles from './styles';
import type { StartCookingBlockProps } from './types';

// The processes take turns in the corner, as on the board: pot, pan, oven, kettle.
const PROCESS_ORDER = ['pot', 'pan', 'oven', 'kettle'] as const;
const PROCESS_TURN_MS = 3000;
// A new process grows in from this size.
const APPEAR_FROM = 0.8;

// B1 · «Почати готування», for everyone (the approved board of 08.12.2026): what cooking here is,
// «Обрати рецепт», the round search button, and a live process icon. The icon rests while the
// tab is out of sight (motion-haptics-sound.mdc); with Reduce Motion on it is the still pot.
export const StartCookingBlock = ({ onPick, onSearch }: StartCookingBlockProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const isReducedMotion = useReduceMotion();
  const isFocused = useIsFocused();
  const isLive = isFocused && !isReducedMotion;
  const [turn, setTurn] = useState(0);
  const appear = useSharedValue(1);
  // With Reduce Motion the pot stays.
  const process = PROCESS_ORDER[isReducedMotion ? 0 : turn]!;

  useEffect(() => {
    if (!isLive) return;
    const id = setInterval(
      () => setTurn(value => (value + 1) % PROCESS_ORDER.length),
      PROCESS_TURN_MS,
    );
    return () => clearInterval(id);
  }, [isLive]);

  useEffect(() => {
    if (isReducedMotion) return;
    appear.value = 0;
    appear.value = withTiming(1, timing.normal);
  }, [turn, isReducedMotion, appear]);

  const appearStyle = useAnimatedStyle(() => ({
    opacity: appear.value,
    transform: [{ scale: APPEAR_FROM + (1 - APPEAR_FROM) * appear.value }],
  }));

  return (
    <View style={styles.card} testID="home-cooking-mode">
      <View style={styles.head}>
        <StyledText variant="heading" onAccent accessibilityRole="header">
          {t('home.startCooking.title')}
        </StyledText>
        <StyledText variant="meta" onAccent>
          {t('home.startCooking.text')}
        </StyledText>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.startCooking.pick')}
          onPress={onPick}
          style={({ pressed }) => [styles.pick, pressed && styles.pressed]}
          testID="home-cooking-start"
        >
          <StyledText variant="button" accent numberOfLines={1}>
            {t('home.startCooking.pick')}
          </StyledText>
        </Pressable>
        <Pressable
          accessibilityRole="search"
          accessibilityLabel={t('home.startCooking.search')}
          onPress={onSearch}
          hitSlop={theme.hitSlop.sm}
          style={({ pressed }) => [styles.search, pressed && styles.pressed]}
          testID="home-cooking-search"
        >
          <Icon name="search" size={theme.metrics.tabBarIcon} intent="onAccent" />
        </Pressable>
      </View>
      <Animated.View
        style={[styles.icon, appearStyle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <ProcessAnimation
          key={process}
          process={process}
          state={isLive ? 'running' : 'waiting'}
          size={theme.metrics.homeStartIcon}
          tone="lineOnAccent"
          testID={`home-cooking-process-${process}`}
        />
      </Animated.View>
    </View>
  );
};
