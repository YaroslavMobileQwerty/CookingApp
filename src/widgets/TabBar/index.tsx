import { BlurView } from 'expo-blur';
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { useReduceTransparency } from '~/shared/hooks/useReduceTransparency';
import { Badge } from '~/shared/ui/components/Badge';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { spring, timing } from '~/shared/ui/motion';

import styles from './styles';
import type { TabBarItem, TabBarProps } from './types';

// Strength of the iOS material under the glass fill; matches the mock-up's 18 pt blur.
const BLUR_INTENSITY = 60;

// A tab change, as a drop of liquid glass: the edge of the lens that faces the new tab springs
// ahead and bounces where it lands, the other edge follows on a softer spring, so the lens
// stretches on the way, runs a little past the tab and settles back. While it travels it is a
// little taller. With Reduce Motion on every value jumps to its end, so nothing moves.
const LENS_RISE = 1.1;

interface TabButtonProps {
  item: TabBarItem;
  isActive: boolean;
  onTabPress: (key: string) => void;
}

const TabButton = ({ item, isActive, onTabPress }: TabButtonProps) => {
  const hasCount = item.badgeCount !== undefined && item.badgeCount > 0;
  const variantStyles = styles.useVariants({ hasCount });
  const { metrics } = useUnistyles().theme;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={item.accessibilityLabel ?? item.label}
      accessibilityState={{ selected: isActive }}
      onPress={() => onTabPress(item.key)}
      style={variantStyles.tab}
      testID={`tab-${item.key}`}
    >
      <View style={variantStyles.tabContent}>
        <View style={variantStyles.icon}>
          <Icon
            name={item.icon}
            size={metrics.tabBarIcon}
            strokeWidth={isActive ? metrics.tabBarIconStrokeActive : metrics.tabBarIconStroke}
            intent={isActive ? 'accent' : 'primary'}
          />
          {(hasCount || item.hasBadgeDot) && (
            <View style={variantStyles.badge}>
              <Badge
                count={hasCount ? item.badgeCount : undefined}
                testID={`tab-${item.key}-badge`}
              />
            </View>
          )}
        </View>
        {isActive ? (
          <StyledText variant="noteXs" bold accent numberOfLines={1}>
            {item.label}
          </StyledText>
        ) : (
          <StyledText variant="micro" numberOfLines={1}>
            {item.label}
          </StyledText>
        )}
      </View>
    </Pressable>
  );
};

// The floating «liquid glass» tab bar (docs/09-design-system.md, «Нижня панель»). With Reduce
// Transparency on it turns opaque. Android blurs only content wrapped in a blur target, which the
// tab screens do not have yet, so there it is opaque too.
export const TabBar = ({ items, activeKey, onTabPress, testID }: TabBarProps) => {
  const isTransparencyReduced = useReduceTransparency();
  const isGlass = Platform.OS === 'ios' && !isTransparencyReduced;
  const variantStyles = styles.useVariants({ isGlass });
  const { space } = useUnistyles().theme;
  const [rowWidth, setRowWidth] = useState(0);

  // Tabs share the row equally, between its side padding and the gaps.
  const padding = space.s4;
  const gap = space.s2;
  const tabWidth = (rowWidth - 2 * padding - gap * (items.length - 1)) / items.length;
  const activeIndex = items.findIndex(item => item.key === activeKey);
  const lensOffset = padding + activeIndex * (tabWidth + gap);
  const lensLeft = useSharedValue(0);
  const lensRight = useSharedValue(0);
  const lensRise = useSharedValue(1);
  const isLensPlaced = useSharedValue(false);
  const placedIndex = useRef(-1);

  // The first layout places the lens where it belongs, and a change of width alone (rotation)
  // moves it at once. A change of tab sends its two edges separately: the leading one on a fast
  // bouncy spring, the trailing one on a slow soft one.
  useEffect(() => {
    if (tabWidth <= 0 || activeIndex === -1) return;
    const left = lensOffset;
    const right = lensOffset + tabWidth;
    const previous = placedIndex.current;
    if (previous === -1 || previous === activeIndex) {
      lensLeft.value = left;
      lensRight.value = right;
    } else {
      const isForward = activeIndex > previous;
      lensLeft.value = withSpring(left, isForward ? spring.soft : spring.bouncy);
      lensRight.value = withSpring(right, isForward ? spring.bouncy : spring.soft);
      lensRise.value = withSequence(withTiming(LENS_RISE, timing.fast), withTiming(1, timing.slow));
    }
    placedIndex.current = activeIndex;
    isLensPlaced.value = true;
  }, [activeIndex, isLensPlaced, lensLeft, lensOffset, lensRight, lensRise, tabWidth]);

  // The stretch is a transform, not a width: the lens keeps the size of a tab and is scaled
  // around its middle. A bouncing edge never leaves the bar: at the first and the last tab the
  // lens is pressed against the side of the bar instead.
  const lensStyle = useAnimatedStyle(() => {
    const left = Math.max(lensLeft.value, padding);
    const right = Math.min(lensRight.value, rowWidth - padding);
    const span = right - left;
    return {
      width: tabWidth,
      opacity: isLensPlaced.value ? 1 : 0,
      transform: [
        { translateX: left + (span - tabWidth) / 2 },
        { scaleX: tabWidth > 0 ? span / tabWidth : 1 },
        { scaleY: lensRise.value },
      ],
    };
  });

  const handleRowLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    setRowWidth(nativeEvent.layout.width);
  };

  return (
    <View style={variantStyles.bar} accessibilityRole="tablist" testID={testID}>
      {isGlass && (
        <View style={variantStyles.glass} testID={testID && `${testID}-glass`}>
          <BlurView intensity={BLUR_INTENSITY} tint="light" style={variantStyles.glass} />
          <View style={variantStyles.glassFill} />
        </View>
      )}
      <View style={variantStyles.row} onLayout={handleRowLayout} testID={testID && `${testID}-row`}>
        {rowWidth > 0 && activeIndex !== -1 && (
          <Animated.View
            style={[variantStyles.lens, lensStyle]}
            testID={testID && `${testID}-lens`}
          />
        )}
        {items.map(item => (
          <TabButton
            key={item.key}
            item={item}
            isActive={item.key === activeKey}
            onTabPress={onTabPress}
          />
        ))}
      </View>
    </View>
  );
};
