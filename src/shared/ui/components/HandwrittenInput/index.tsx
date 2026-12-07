import { useUnistyles } from 'react-native-unistyles';

import { SheetTextInput } from '~/shared/ui/components/BottomSheet/SheetTextInput';
import { MAX_FONT_SIZE_MULTIPLIER } from '~/shared/ui/components/StyledText/styles';

import styles from './styles';
import type { HandwrittenInputProps } from './types';

// A note written by hand in blue ink on a single underline: notebook edits and cooking notes.
export const HandwrittenInput = ({
  placeholder,
  isMultiline = false,
  ref,
  testID,
  ...inputProps
}: HandwrittenInputProps) => {
  const { theme } = useUnistyles();

  return (
    <SheetTextInput
      {...inputProps}
      ref={ref}
      multiline={isMultiline}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.text.secondary}
      selectionColor={theme.colors.fill.accent}
      accessibilityLabel={placeholder}
      maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
      style={styles.input}
      testID={testID}
    />
  );
};
