import { View } from 'react-native';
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
  ref,
  testID,
  ...inputProps
}: TextInputFieldProps) => {
  const { theme } = useUnistyles();

  const variantStyles = styles.useVariants({
    hasError: Boolean(error),
    isMultiline,
    isCompact: isMultiline && isCompact,
  });

  return (
    <View style={variantStyles.container}>
      {label && (
        <StyledText variant="meta" secondary>
          {label}
        </StyledText>
      )}
      <View style={variantStyles.field}>
        {icon && <Icon name={icon} intent="secondary" />}
        <SheetTextInput
          {...inputProps}
          ref={ref}
          multiline={isMultiline}
          textAlignVertical={isMultiline ? 'top' : 'center'}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text.secondary}
          selectionColor={theme.colors.fill.accent}
          accessibilityLabel={label ?? placeholder}
          accessibilityHint={error}
          maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
          style={variantStyles.input}
          testID={testID}
        />
      </View>
      {error && (
        <StyledText variant="meta" danger accessibilityRole="alert">
          {error}
        </StyledText>
      )}
    </View>
  );
};
