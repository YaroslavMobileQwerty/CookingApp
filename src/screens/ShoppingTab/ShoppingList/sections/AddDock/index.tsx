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

import styles, { DOCK_FROM, PLUS_GLYPH } from './styles';
import type { AddDockProps, AddMode } from './types';

const MODES: readonly AddMode[] = ['product', 'recipe'];

const PlusButton = ({ isRaised, onOpen }: Pick<AddDockProps, 'isRaised' | 'onOpen'>) => {
  const { t } = useTranslation();
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isRaised, isPressed });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('shopping.dock.open')}
      onPress={onOpen}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.button}
      testID="shopping-add-open"
    >
      <Icon name="plus" size={PLUS_GLYPH} intent="onAccent" />
    </Pressable>
  );
};

const SubmitButton = ({ isDisabled, onSubmit }: { isDisabled: boolean; onSubmit: () => void }) => {
  const { t } = useTranslation();
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isDisabled, isPressed });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('shopping.addBar.title')}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onSubmit}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.submit}
      testID="shopping-add-submit"
    >
      <Icon name="plus" size={PLUS_GLYPH} intent="onAccent" />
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

  if (!isOpen) return <PlusButton isRaised={isRaised} onOpen={onOpen} />;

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
          {mode === 'product' && (
            <SubmitButton isDisabled={query.trim().length === 0} onSubmit={onSubmit} />
          )}
        </View>
      </Animated.View>
    </>
  );
};
