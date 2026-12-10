import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { RecipeNotesProps } from './types';

// D1 · «Мої нотатки»: what I wrote while cooking (F2), right after it (F7) or here, newest
// first. «Дописати» opens the note sheet for this recipe.
export const RecipeNotes = ({ notes, onAdd }: RecipeNotesProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.section} testID="recipe-notes">
      <View style={styles.head}>
        <View style={styles.title}>
          <StyledText variant="titleSm" accent accessibilityRole="header">
            {t('recipe.notes.title')}
          </StyledText>
        </View>
        <Button
          label={t('recipe.notes.add')}
          icon="pen"
          variant="ghost"
          size="md"
          onPress={onAdd}
          testID="recipe-notes-add"
        />
      </View>
      {notes.map(note => (
        <View key={note.key} testID={`recipe-note-${note.key}`}>
          <StyledText variant="note" accent>
            {note.text}
          </StyledText>
          <StyledText variant="meta" secondary>
            {note.when}
          </StyledText>
        </View>
      ))}
    </View>
  );
};
