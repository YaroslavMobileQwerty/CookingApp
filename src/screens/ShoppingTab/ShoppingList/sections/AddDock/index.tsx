import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { usePressed } from '~/shared/hooks/usePressed';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Icon } from '~/shared/ui/icons/Icon';
import { timing } from '~/shared/ui/motion';
import { PlusButton } from '~/widgets/PlusButton';
import { PLUS_GLYPH } from '~/widgets/PlusButton/styles';

import styles, { DOCK_FROM } from './styles';
import type { AddDockProps, AddMode } from './types';

const MODES: readonly AddMode[] = ['product', 'recipe'];

const CLEAR_TURN_DEG = 45;

// «+» next to the field (decision 11.12.2026): off while the field is empty; once something is
// typed the glyph turns 45° into «×», and a tap clears the text. It never adds anything.
const ClearButton = ({ hasText, onClear }: { hasText: boolean; onClear: () => void }) => {
  const { t } = useTranslation();
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isDisabled: !hasText, isPressed });
  const turn = useSharedValue(hasText ? 1 : 0);

  // Reduce Motion: the preset jumps straight to the end angle.
  useEffect(() => {
    turn.value = withTiming(hasText ? 1 : 0, timing.fast);
  }, [hasText, turn]);

  const turned = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value * CLEAR_TURN_DEG}deg` }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(hasText ? 'shopping.dock.clear' : 'shopping.addBar.title')}
      accessibilityState={{ disabled: !hasText }}
      disabled={!hasText}
      onPress={onClear}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.submit}
      testID="shopping-add-clear"
    >
      <Animated.View style={turned}>
        <Icon name="plus" size={PLUS_GLYPH} intent="onAccent" />
      </Animated.View>
    </Pressable>
  );
};

// G1 · adding, variant Б (docs/06-interactions/G-shopping.md): the list runs to the bottom and a
// flat blue «+» stands over the tab bar. A tap opens the dock in its place: «Продукт / Рецепт»,
// what was found and the field. While typing the dock rides over the keyboard.
export const AddDock = ({
  isOpen,
  mode,
  query,
  caption,
  isRaised,
  onOpen,
  onClose,
  onModeChange,
  onQuery,
  onSubmit,
  children,
  testID,
}: AddDockProps) => {
  const { t } = useTranslation();
  const variantStyles = styles.useVariants({ isRaised });
  const shown = useSharedValue(0);

  // The dock grows out of the corner the «+» stood in; with Reduce Motion it is there at once.
  useEffect(() => {
    shown.value = isOpen ? withTiming(1, timing.normal) : 0;
  }, [isOpen, shown]);

  const appear = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ scale: DOCK_FROM.scale + (1 - DOCK_FROM.scale) * shown.value }],
  }));

  if (!isOpen) {
    return (
      <View style={variantStyles.button}>
        <PlusButton
          accessibilityLabel={t('shopping.dock.open')}
          onPress={onOpen}
          testID="shopping-add-open"
        />
      </View>
    );
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.a11y.close')}
        onPress={onClose}
        style={styles.backdrop}
        testID="shopping-add-close"
      />
      <Animated.View style={[variantStyles.dock, appear]} testID={testID}>
        <View style={styles.top}>
          <View style={styles.modes}>
            <SegmentedControl
              options={MODES.map(value => ({ value, label: t(`shopping.addBar.${value}`) }))}
              selectedValue={mode}
              onChange={onModeChange}
              tone="accent"
              testID="shopping-add-mode"
            />
          </View>
          {caption && (
            <StyledText variant="meta" secondary testID="shopping-add-caption">
              {caption}
            </StyledText>
          )}
        </View>
        {children && (
          <ScrollView style={styles.results} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        )}
        <View style={styles.fieldRow}>
          <View style={styles.field}>
            <TextInputField
              key={mode}
              value={query}
              onChangeText={onQuery}
              onSubmitEditing={onSubmit}
              placeholder={t(`shopping.addBar.${mode}Placeholder`)}
              icon={mode === 'product' ? 'cart' : 'book'}
              returnKeyType={mode === 'product' ? 'done' : 'search'}
              submitBehavior={mode === 'product' ? 'submit' : 'blurAndSubmit'}
              autoFocus
              testID={`shopping-add-${mode}-field`}
            />
          </View>
          <ClearButton hasText={query.length > 0} onClear={() => onQuery('')} />
        </View>
      </Animated.View>
    </>
  );
};
