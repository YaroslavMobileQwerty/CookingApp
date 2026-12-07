import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { NOTE_MAX_LENGTH } from '~/shared/store/notes';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { HandwrittenInput } from '~/shared/ui/components/HandwrittenInput';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CookingNoteSheetProps } from './types';

// Not in the interaction tables: named after the sheets around it (unconfirmed).
export const COOKING_NOTE_SHEET = 'sheet_cooking_note';

// F2 · «Дописати нотатку» and F7 · the same: a handwritten field up to 200 characters and
// «Зберегти». With several dishes, chips over the field pick whose recipe gets the note.
export const CookingNoteSheet = ({
  isOpen,
  dishes,
  initialRecipeId,
  onSave,
  onDismiss,
}: CookingNoteSheetProps) => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [recipeId, setRecipeId] = useState(initialRecipeId);
  const [openedWith, setOpenedWith] = useState(initialRecipeId);

  // A new opening starts from the dish the screen suggests, not from the last choice.
  if (openedWith !== initialRecipeId) {
    setOpenedWith(initialRecipeId);
    setRecipeId(initialRecipeId);
  }

  const trimmed = text.trim();

  const save = () => {
    onSave(recipeId, trimmed);
    setText('');
  };

  return (
    <BottomSheet code={COOKING_NOTE_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="cooking-note-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('cooking.note.title')}
        </StyledText>
        {dishes.length > 1 && (
          <View style={styles.dishes}>
            {dishes.map(dish => (
              <Chip
                key={dish.recipeId}
                label={dish.title}
                isSelected={dish.recipeId === recipeId}
                onPress={() => setRecipeId(dish.recipeId)}
                testID={`note-dish-${dish.recipeId}`}
              />
            ))}
          </View>
        )}
        <HandwrittenInput
          value={text}
          onChangeText={setText}
          placeholder={t('cooking.note.placeholder')}
          maxLength={NOTE_MAX_LENGTH}
          isMultiline
          testID="note-input"
        />
        <Button
          label={t('cooking.note.save')}
          onPress={save}
          isDisabled={trimmed.length === 0}
          testID="note-save"
        />
      </View>
    </BottomSheet>
  );
};
