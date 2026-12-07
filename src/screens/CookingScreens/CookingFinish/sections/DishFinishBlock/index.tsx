import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { MAX_RATING } from '~/shared/store/history';
import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { DishFinishBlockProps } from './types';

const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1);

// F7 · one dish: rating, photo, note and share. Repeated under each dish's title when several
// were cooked (assumption in F-cooking.md).
export const DishFinishBlock = ({
  recipeId,
  title,
  ink,
  rating,
  photo,
  note,
  onRate,
  onPhoto,
  onNote,
  onShare,
}: DishFinishBlockProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  return (
    <View style={styles.block} testID={`finish-dish-${recipeId}`}>
      {title !== undefined && (
        <StyledText variant="titleSm" ink={ink} accessibilityRole="header">
          {title}
        </StyledText>
      )}
      <Card>
        <View style={styles.card}>
          <StyledText variant="body" bold>
            {t('cooking.finish.rateTitle')}
          </StyledText>
          <View style={styles.stars} accessibilityRole="radiogroup">
            {STARS.map(value => {
              const isOn = rating !== undefined && value <= rating;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityLabel={t('cooking.finish.star', { count: value })}
                  accessibilityState={{ checked: rating === value }}
                  onPress={() => onRate(value)}
                  style={styles.star}
                  testID={`finish-star-${recipeId}-${value}`}
                >
                  <Icon
                    name={isOn ? 'starFilled' : 'star'}
                    size={theme.metrics.ratingStar}
                    intent={isOn ? 'accent' : 'primary'}
                  />
                </Pressable>
              );
            })}
          </View>
          {photo ? (
            <View style={styles.photo} testID={`finish-photo-done-${recipeId}`}>
              <Icon name={photo.isPublic ? 'globe' : 'lock'} intent="success" />
              <StyledText variant="bodySm" success>
                {photo.isPublic
                  ? t('cooking.finish.photoPublic')
                  : t('cooking.finish.photoPrivate')}
              </StyledText>
            </View>
          ) : (
            <Button
              label={t('cooking.finish.photo')}
              variant="secondary"
              icon="camera"
              onPress={onPhoto}
              testID={`finish-photo-${recipeId}`}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('cooking.final.note')}
            onPress={onNote}
            style={styles.note(ink)}
            testID={`finish-note-${recipeId}`}
          >
            <StyledText variant="note" secondary={note === undefined} ink={note ? ink : undefined}>
              {note ?? t('cooking.finish.notePlaceholder')}
            </StyledText>
          </Pressable>
          <StyledText variant="meta" secondary>
            {t('cooking.finish.noteHint')}
          </StyledText>
        </View>
      </Card>
      <Button
        label={t('cooking.finish.share')}
        variant="ghost"
        icon="share"
        onPress={onShare}
        testID={`finish-share-${recipeId}`}
      />
    </View>
  );
};
