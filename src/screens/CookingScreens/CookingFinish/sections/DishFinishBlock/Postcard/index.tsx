import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { MAX_RATING } from '~/shared/store/history';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { PostcardProps } from './types';

const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1);

// F7 · the postcard: the photo of the result (or a frame that offers to take it), the dish's
// title, the stars and «приготовано з CookMore». Everything happens on it; «Поділитись» sends it
// as a picture once it has a photo.
export const Postcard = ({
  recipeId,
  title,
  photoUri,
  rating,
  onRate,
  onPhoto,
  cardRef,
}: PostcardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  return (
    <View style={styles.tilt}>
      <View
        ref={cardRef}
        collapsable={false}
        style={styles.card}
        testID={`finish-card-${recipeId}`}
      >
        {photoUri ? (
          <RecipePhoto
            path={photoUri}
            accessibilityLabel={title}
            frameStyle={styles.frame}
            testID={`finish-photo-done-${recipeId}`}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('cooking.finish.photo')}
            onPress={onPhoto}
            style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
            testID={`finish-photo-${recipeId}`}
          >
            <Icon name="camera" size={theme.metrics.ratingStar} intent="accent" />
            <StyledText variant="bodySm" semibold accent>
              {t('cooking.finish.photo')}
            </StyledText>
          </Pressable>
        )}
        <StyledText variant="titleMd" accent numberOfLines={2}>
          {title}
        </StyledText>
        <View style={styles.bottom}>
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
                    size={theme.metrics.ratingStarCard}
                    intent={isOn ? 'accent' : 'secondary'}
                  />
                </Pressable>
              );
            })}
          </View>
          <View style={styles.madeWith}>
            <StyledText variant="micro" secondary testID={`finish-made-with-${recipeId}`}>
              {t('cooking.finish.madeWith')}
            </StyledText>
          </View>
        </View>
      </View>
    </View>
  );
};
