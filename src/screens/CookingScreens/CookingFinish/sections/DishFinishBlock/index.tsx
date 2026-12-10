import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { fadeIn, fadeOut, layoutChange } from '~/shared/ui/motion';

import { NoteComposer } from './NoteComposer';
import { Postcard } from './Postcard';
import styles from './styles';
import type { DishFinishBlockProps } from './types';

// F7 · one dish: the postcard with its photo and stars, the notes written here and «Дописати
// нотатку». The note field takes the postcard's place: the card folds into a row over it and
// unfolds back after «Зберегти» or «Скасувати». Repeated under each dish's title when several
// were cooked (assumption in F-cooking.md).
export const DishFinishBlock = ({
  recipeId,
  dishTitle,
  title,
  ink,
  rating,
  photoUri,
  notes,
  isComposing,
  cardRef,
  onRate,
  onPhoto,
  onComposeNote,
  onSaveNote,
  onCancelNote,
  onShare,
}: DishFinishBlockProps) => {
  const { t } = useTranslation();

  return (
    <Animated.View layout={layoutChange} style={styles.block} testID={`finish-dish-${recipeId}`}>
      {title !== undefined && !isComposing && (
        <StyledText variant="titleSm" ink={ink} accessibilityRole="header">
          {title}
        </StyledText>
      )}
      {isComposing ? (
        <Animated.View key="composer" entering={fadeIn} exiting={fadeOut} layout={layoutChange}>
          <NoteComposer
            recipeId={recipeId}
            title={dishTitle}
            photoUri={photoUri}
            rating={rating}
            onSave={onSaveNote}
            onCancel={onCancelNote}
          />
        </Animated.View>
      ) : (
        <Animated.View key="card" entering={fadeIn} exiting={fadeOut} layout={layoutChange}>
          <View style={styles.block}>
            <Postcard
              recipeId={recipeId}
              title={dishTitle}
              photoUri={photoUri}
              rating={rating}
              onRate={onRate}
              onPhoto={onPhoto}
              cardRef={cardRef}
            />
            <View style={styles.under}>
              <StyledText variant="meta" secondary isCentered testID={`finish-hint-${recipeId}`}>
                {photoUri ? t('cooking.finish.hintPhoto') : t('cooking.finish.hintEmpty')}
              </StyledText>
              {notes.map((note, index) => (
                <View key={`${index}-${note}`} style={styles.note}>
                  <StyledText variant="note" ink={ink} testID={`finish-note-text-${recipeId}`}>
                    {note}
                  </StyledText>
                  <StyledText variant="meta" secondary>
                    {t('cooking.finish.noteHint')}
                  </StyledText>
                </View>
              ))}
              <Button
                label={t('cooking.final.note')}
                variant="secondary"
                size="md"
                icon="pen"
                onPress={onComposeNote}
                testID={`finish-note-${recipeId}`}
              />
              {onShare && (
                <Button
                  label={photoUri ? t('cooking.finish.shareCard') : t('cooking.finish.share')}
                  variant="ghost"
                  icon="share"
                  onPress={onShare}
                  testID={`finish-share-${recipeId}`}
                />
              )}
            </View>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
};
