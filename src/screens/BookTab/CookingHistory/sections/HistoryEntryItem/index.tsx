import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { MAX_RATING } from '~/domain/book/history';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { HistoryEntryItemProps } from './types';

const ICON_SHARE = 0.6;
const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1);

// H3 «Запис» (the board of 08.12.2026): folded, the photo, the title, when and the stars; open, a
// card with the title as a link to D1, the photo of that cooking, how long it took, the servings,
// the notes and «Приготувати знову».
export const HistoryEntryItem = ({
  entry,
  isOpen,
  onToggle,
  onOpenRecipe,
  onCookAgain,
}: HistoryEntryItemProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const ratingLabel = entry.rating
    ? t('book.historyScreen.rating', { rating: entry.rating, max: MAX_RATING })
    : undefined;

  const stars = entry.rating ? (
    <View style={styles.stars} accessibilityLabel={ratingLabel} accessibilityRole="image">
      {STARS.map(star => (
        <Icon
          key={star}
          name={star <= entry.rating! ? 'starFilled' : 'star'}
          size={theme.metrics.ratingStarSm}
          intent={star <= entry.rating! ? 'accent' : 'secondary'}
        />
      ))}
    </View>
  ) : null;

  if (!isOpen) {
    return (
      <Pressable
        onPress={onToggle}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={[entry.title, entry.when, ratingLabel].filter(Boolean).join(', ')}
        accessibilityState={{ expanded: false }}
        testID={`history-entry-${entry.id}`}
      >
        <View style={styles.thumb}>
          <RecipePhoto
            path={entry.thumb}
            isThumb
            accessibilityLabel={entry.title}
            fallback={
              <ProcessIcon process={entry.process} size={theme.metrics.photoThumbSm * ICON_SHARE} />
            }
          />
        </View>
        <View style={styles.lines}>
          <StyledText variant="body" semibold numberOfLines={1}>
            {entry.title}
          </StyledText>
          <View style={styles.meta}>
            <StyledText variant="micro" secondary numberOfLines={1}>
              {entry.when}
            </StyledText>
            {stars}
          </View>
        </View>
        <Icon name="chevdown" size={theme.metrics.iconButtonSmGlyph} intent="secondary" />
      </Pressable>
    );
  }

  return (
    <View style={styles.card} testID={`history-details-${entry.id}`}>
      <View style={styles.cardHead}>
        <View style={styles.lines}>
          <Pressable
            onPress={onOpenRecipe}
            style={({ pressed }) => [styles.titleLink, pressed && styles.pressed]}
            accessibilityRole="link"
            accessibilityLabel={entry.title}
            testID={`history-title-${entry.id}`}
          >
            <StyledText variant="bodyLg" bold numberOfLines={2}>
              {entry.title}
            </StyledText>
          </Pressable>
          <View style={styles.meta}>
            <StyledText variant="micro" secondary numberOfLines={1}>
              {entry.when}
            </StyledText>
            {stars}
          </View>
        </View>
        <Pressable
          onPress={onToggle}
          style={({ pressed }) => [styles.fold, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t('book.historyScreen.fold')}
          accessibilityState={{ expanded: true }}
          testID={`history-entry-${entry.id}`}
        >
          <View style={styles.up}>
            <Icon name="chevdown" size={theme.metrics.iconButtonSmGlyph} intent="secondary" />
          </View>
        </Pressable>
      </View>
      {entry.cookedPhoto && (
        <View style={styles.photo}>
          <RecipePhoto
            path={entry.cookedPhoto}
            accessibilityLabel={t('book.historyScreen.photo')}
            testID={`history-photo-${entry.id}`}
          />
        </View>
      )}
      <View style={styles.facts}>
        <View style={styles.fact}>
          <Icon name="clock" size={theme.metrics.iconButtonSmGlyph} intent="secondary" />
          <StyledText variant="meta" secondary>
            {entry.elapsed}
          </StyledText>
        </View>
        <View style={styles.fact}>
          <Icon name="people" size={theme.metrics.iconButtonSmGlyph} intent="secondary" />
          <StyledText variant="meta" secondary>
            {entry.servings}
          </StyledText>
        </View>
      </View>
      {entry.notes.map(note => (
        <StyledText key={note.key} variant="note" accent>
          {note.text}
        </StyledText>
      ))}
      <Button
        label={t('book.historyScreen.cookAgain')}
        variant="secondary"
        onPress={onCookAgain}
        testID={`history-cook-again-${entry.id}`}
      />
    </View>
  );
};
