import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, type LayoutChangeEvent, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { timing } from '~/shared/ui/motion';

import { placeMenu } from './placement';
import styles, { MENU_START_SCALE } from './styles';
import type { RowMenuItem, RowMenuProps, WindowRect } from './types';

const MenuItem = ({ item, isFirst }: { item: RowMenuItem; isFirst: boolean }) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isFirst, isPressed });

  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityLabel={item.label}
      onPress={item.onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.item}
      testID={item.testID}
    >
      <Icon name={item.icon} intent="accent" />
      <StyledText variant="body" semibold numberOfLines={1}>
        {item.label}
      </StyledText>
    </Pressable>
  );
};

// E8 · the card of actions for a tapped row. It lies over the page, so no row moves; a tap
// anywhere else (or the Android back button) closes it.
export const RowMenu = ({ anchor, items, onDismiss, testID }: RowMenuProps) => {
  const { t } = useTranslation();
  const { theme, rt } = useUnistyles();
  const hostRef = useRef<ComponentRef<typeof View>>(null);
  const [host, setHost] = useState<WindowRect | null>(null);
  const [line, setLine] = useState<WindowRect | null>(null);
  const [menuHeight, setMenuHeight] = useState<number | null>(null);
  const offset = useSharedValue(0);
  const shown = useSharedValue(0);

  const top =
    line && host && menuHeight !== null
      ? placeMenu(line, host, menuHeight, {
          gap: theme.space.s8,
          top: rt.insets.top + theme.space.s8,
          bottom: rt.insets.bottom + theme.space.s16,
        })
      : null;

  useEffect(() => {
    if (top === null) return;
    offset.value = top;
    shown.value = withTiming(1, timing.fast);
  }, [top, offset, shown]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    return () => subscription.remove();
  }, [onDismiss]);

  const motion = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [
      { translateY: offset.value },
      { scale: MENU_START_SCALE + (1 - MENU_START_SCALE) * shown.value },
    ],
  }));

  // The host covers the page, so the page cannot scroll while the card is open and the line stays
  // where it was measured.
  const handleHostLayout = () => {
    hostRef.current?.measureInWindow((x, y, width, height) => setHost({ x, y, width, height }));
    anchor.current?.measureInWindow((x, y, width, height) => setLine({ x, y, width, height }));
  };

  const handleMenuLayout = (event: LayoutChangeEvent) =>
    setMenuHeight(event.nativeEvent.layout.height);

  return (
    <View
      ref={hostRef}
      style={styles.host}
      onLayout={handleHostLayout}
      accessibilityViewIsModal
      testID={testID}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={t('common.a11y.close')}
        testID={`${testID}-dismiss`}
      />
      <Animated.View
        style={[styles.menu, motion]}
        onLayout={handleMenuLayout}
        accessibilityRole="menu"
        testID={`${testID}-card`}
      >
        {items.map((item, index) => (
          <MenuItem key={item.testID} item={item} isFirst={index === 0} />
        ))}
      </Animated.View>
    </View>
  );
};
