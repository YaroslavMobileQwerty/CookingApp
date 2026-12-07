import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { NotebookRowProps } from './types';

// E8 · one printed line (the title, an ingredient or a step) with my handwriting over it: the old
// value struck through, the new one in blue, a note in the margin.
export const NotebookRow = ({
  printed,
  printedMeta,
  handwritten,
  note,
  isStruck,
  actions,
  editor,
  onPress,
  onNotePress,
  isHeading = false,
  testID,
}: NotebookRowProps) => {
  const { t } = useTranslation();
  const label = [printed, printedMeta, handwritten].filter(Boolean).join(', ');

  return (
    <View style={styles.row}>
      {actions && (
        <View style={styles.actions} testID={`${testID}-actions`}>
          {actions.map(action => (
            <Button
              key={action.testID}
              label={action.label}
              variant="secondary"
              size="md"
              onPress={action.onPress}
              testID={action.testID}
            />
          ))}
        </View>
      )}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={t('notebook.rowHint')}
        accessibilityState={{ expanded: Boolean(actions) }}
        style={({ pressed }) => [styles.line, pressed && styles.pressed]}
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
          onPress={onNotePress}
          accessibilityRole="button"
          accessibilityLabel={t('notebook.noteLabel', { note })}
          style={({ pressed }) => [styles.note, pressed && styles.pressed]}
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
