import { type ComponentRef, useRef, useState } from 'react';
import { Pressable, type TextInput, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { SheetTextInput } from '~/shared/ui/components/BottomSheet/SheetTextInput';
import { MAX_FONT_SIZE_MULTIPLIER } from '~/shared/ui/components/StyledText/styles';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { TextInputFieldProps } from './types';

export const TextInputField = ({
  placeholder,
  label,
  icon,
  error,
  isMultiline = false,
  isCompact = false,
  isLabelInside = false,
  isInline = false,
  isRound = false,
  accessibilityLabel,
  onFocus,
  onBlur,
  ref,
  testID,
  ...inputProps
}: TextInputFieldProps) => {
  const { theme } = useUnistyles();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [isFocused, setIsFocused] = useState(false);

  const variantStyles = styles.useVariants({
    hasError: Boolean(error),
    isFocused: isFocused && !isInline,
    isMultiline,
    isCompact: isMultiline && isCompact,
    isSmall: !isMultiline && isCompact,
    isLabelInside,
    isInline,
    isRound: isRound && !isInline,
  });

  // The caller's ref and ours, so a tap on the label inside the box focuses the text.
  const setRef = (node: ComponentRef<typeof TextInput> | null) => {
    inputRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <View style={variantStyles.container}>
      {label && !isLabelInside && !isInline && (
        <StyledText variant="meta" secondary>
          {label}
        </StyledText>
      )}
      <Pressable
        accessible={false}
        onPress={() => inputRef.current?.focus()}
        style={variantStyles.field}
      >
        {icon && <Icon name={icon} intent="secondary" />}
        {label && isLabelInside && (
          <StyledText variant="meta" secondary numberOfLines={1}>
            {label}
          </StyledText>
        )}
        {label && isInline && (
          <View style={styles.inlineLabel}>
            <StyledText variant="caption" secondary numberOfLines={2}>
              {label}
            </StyledText>
          </View>
        )}
        <SheetTextInput
          {...inputProps}
          ref={setRef}
          multiline={isMultiline}
          textAlignVertical={isMultiline ? 'top' : 'center'}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text.secondary}
          selectionColor={theme.colors.fill.accent}
          accessibilityLabel={accessibilityLabel ?? label ?? placeholder}
          accessibilityHint={error}
          onFocus={event => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
          style={variantStyles.input}
          testID={testID}
        />
      </Pressable>
      {error && (
        <StyledText variant="meta" danger accessibilityRole="alert">
          {error}
        </StyledText>
      )}
    </View>
  );
};
