import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { RecipeCard } from '~/widgets/RecipeCard';

import styles from './styles';
import type { SuggestionsBlockProps } from './types';

const LOADING_ROWS = [0, 1, 2] as const;

// B1 · «Що приготувати сьогодні», named for the time of day («На вечерю»; the approved board of
// 08.12.2026): three recipe rows without lines between them. While the pool loads the rows are
// skeletons; with nothing to show, or when the server failed, the section is not drawn: the
// «Не знаю, що хочу» banner above stays the way in.
export const SuggestionsBlock = ({
  state,
  meal,
  cards,
  onOpen,
  onBookmark,
}: SuggestionsBlockProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  if (state === 'hidden') return null;
  return (
    <View style={styles.root} testID="home-suggestions">
      <StyledText variant="titleMd" accessibilityRole="header">
        {t(`search.today.${meal}`)}
      </StyledText>
      {state === 'loading' && (
        <View style={styles.loading} testID="home-suggestions-loading">
          {LOADING_ROWS.map(row => (
            <Skeleton key={row} height={theme.metrics.photoThumb} />
          ))}
        </View>
      )}
      {state === 'cards' && (
        <View testID="home-suggestions-cards">
          {cards.map((card, index) => (
            <RecipeCard
              key={card.id}
              title={card.title}
              meta={card.meta}
              parallel={card.parallel}
              process={card.process}
              coverPhoto={card.coverPhoto}
              coverBlurhash={card.coverBlurhash}
              hasDivider={false}
              onPress={() => onOpen(card, index)}
              bookmark={
                card.isSaved === undefined
                  ? undefined
                  : {
                      isSaved: card.isSaved,
                      accessibilityLabel: card.isSaved
                        ? t('home.suggestions.unsave')
                        : t('home.suggestions.save'),
                      onPress: () => onBookmark(card),
                      testID: `home-suggestion-bookmark-${card.id}`,
                    }
              }
              testID={`home-suggestion-${card.id}`}
            />
          ))}
        </View>
      )}
    </View>
  );
};
