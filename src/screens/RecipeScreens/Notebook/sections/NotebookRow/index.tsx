import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { NotebookRowProps } from './types';

// E8 · one printed line (the title, an ingredient or a step) with my handwriting over it: the old
// value struck through, the new one in blue, a note in the margin. Its menu lies over the page, so
// opening it moves nothing.
export const NotebookRow = ({
  printed,
  printedMeta,
  handwritten,
  note,
  isStruck,
  isSelected,
  isNoteSelected,
  anchorRef,
  editor,
  onPress,
  onNotePress,
  isHeading = false,
  testID,
}: NotebookRowProps) => {
  const { t } = useTranslation();
  const variantStyles = styles.useVariants({ isLineSelected: isSelected, isNoteSelected });
  const label = [printed, printedMeta, handwritten].filter(Boolean).join(', ');

  return (
    <View style={styles.row}>
      <Pressable
        ref={isSelected ? anchorRef : undefined}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={t('notebook.rowHint')}
        accessibilityState={{ expanded: isSelected }}
        style={({ pressed }) => [variantStyles.line, pressed && styles.pressed]}
        testID={testID}
      >
        {printed !== undefined && (
          <View style={styles.printed}>
            <View style={styles.text}>
              <StyledText variant={isHeading ? 'titleMd' : 'bodySm'} isStruckThrough={isStruck}>
                {printed}
              </StyledText>
            </View>
            {printedMeta && (
              <StyledText variant="bodySm" secondary isStruckThrough={isStruck}>
                {printedMeta}
              </StyledText>
            )}
          </View>
        )}
        {handwritten && (
          <StyledText variant="note" accent testID={`${testID}-handwritten`}>
            {handwritten}
          </StyledText>
        )}
      </Pressable>
      {editor}
      {note && (
        <Pressable
          ref={isNoteSelected ? anchorRef : undefined}
          onPress={onNotePress}
          accessibilityRole="button"
          accessibilityLabel={t('notebook.noteLabel', { note })}
          accessibilityState={{ expanded: isNoteSelected }}
          style={({ pressed }) => [variantStyles.note, pressed && styles.pressed]}
          testID={`${testID}-note`}
        >
          <StyledText variant="noteSm" accent>
            {note}
          </StyledText>
        </Pressable>
      )}
    </View>
  );
};
