import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { MAX_RATING } from '~/shared/store/history';
import { NOTE_MAX_LENGTH } from '~/shared/store/notes';
import { Button } from '~/shared/ui/components/Button';
import { HandwrittenInput } from '~/shared/ui/components/HandwrittenInput';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { NoteComposerProps } from './types';

const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1);

// F7 · «Дописати нотатку»: the postcard folds into a row and a handwritten field up to 200
// characters opens under it, with the count, «Скасувати» and «Зберегти».
export const NoteComposer = ({
  recipeId,
  title,
  photoUri,
  rating,
  onSave,
  onCancel,
}: NoteComposerProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const [text, setText] = useState('');
  const trimmed = text.trim();

  return (
    <View style={styles.composer} testID={`finish-note-composer-${recipeId}`}>
      <View style={styles.mini} testID={`finish-card-mini-${recipeId}`}>
        {photoUri && (
          <RecipePhoto
            path={photoUri}
            isThumb
            accessibilityLabel={title}
            frameStyle={styles.thumb}
          />
        )}
        <View style={styles.miniText}>
          <StyledText variant="titleSm" accent numberOfLines={1}>
            {title}
          </StyledText>
          {rating !== undefined && (
            <View
              style={styles.stars}
              accessibilityLabel={t('cooking.finish.star', { count: rating })}
            >
              {STARS.map(value => (
                <Icon
                  key={value}
                  name={value <= rating ? 'starFilled' : 'star'}
                  size={theme.metrics.ratingStarSm}
                  intent={value <= rating ? 'accent' : 'secondary'}
                />
              ))}
            </View>
          )}
        </View>
      </View>
      <View style={styles.field}>
        <View style={styles.label}>
          <StyledText variant="overline" secondary>
            {t('cooking.finish.noteLabel')}
          </StyledText>
          <StyledText variant="meta" secondary testID="finish-note-count">
            {t('cooking.finish.noteCount', { count: text.length, max: NOTE_MAX_LENGTH })}
          </StyledText>
        </View>
        <HandwrittenInput
          value={text}
          onChangeText={setText}
          placeholder={t('cooking.note.placeholder')}
          maxLength={NOTE_MAX_LENGTH}
          isMultiline
          autoFocus
          testID="note-input"
        />
        <StyledText variant="meta" secondary>
          {t('cooking.finish.noteHint')}
        </StyledText>
      </View>
      <View style={styles.actions}>
        <Button
          label={t('common.cancel')}
          variant="ghost"
          size="md"
          onPress={onCancel}
          testID="note-cancel"
        />
        <Button
          label={t('cooking.note.save')}
          size="md"
          onPress={() => onSave(trimmed)}
          isDisabled={trimmed.length === 0}
          testID="note-save"
        />
      </View>
    </View>
  );
};
