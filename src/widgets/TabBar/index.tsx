import { BlurView } from 'expo-blur';
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { useReduceTransparency } from '~/shared/hooks/useReduceTransparency';
import { Badge } from '~/shared/ui/components/Badge';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { timing } from '~/shared/ui/motion';

import styles from './styles';
import type { TabBarItem, TabBarProps } from './types';

// Strength of the iOS material under the glass fill; matches the mock-up's 18 pt blur.
const BLUR_INTENSITY = 60;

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
  const lensX = useSharedValue(0);
  const isLensPlaced = useSharedValue(false);
  const hasLayout = useRef(false);

  // The first layout places the lens where it belongs; after that it slides to each new tab.
  useEffect(() => {
    if (tabWidth <= 0 || activeIndex === -1) return;
    lensX.value = hasLayout.current ? withTiming(lensOffset, timing.normal) : lensOffset;
    hasLayout.current = true;
    isLensPlaced.value = true;
  }, [activeIndex, isLensPlaced, lensOffset, lensX, tabWidth]);

  const lensStyle = useAnimatedStyle(() => ({
    width: tabWidth,
    opacity: isLensPlaced.value ? 1 : 0,
    transform: [{ translateX: lensX.value }],
  }));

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
