import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { ListItem } from '~/shared/ui/components/ListItem';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { RecipeCard } from '~/widgets/RecipeCard';

import styles from './styles';
import type { SuggestionsBlockProps } from './types';

const LOADING_ROWS = [0, 1, 2] as const;

// B1 · «Що приготувати сьогодні»: three recipe cards and the way into C3. While the pool loads the
// cards are skeletons; with nothing to show, or when the server failed, only «Не знаю, що хочу»
// stays.
export const SuggestionsBlock = ({
  state,
  cards,
  onOpen,
  onBookmark,
  onDiscover,
}: SuggestionsBlockProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  return (
    <View style={styles.root} testID="home-suggestions">
      <StyledText variant="overline" secondary accessibilityRole="header">
        {t('home.suggestions.title')}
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
              hasDivider={index > 0}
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
      <ListItem
        title={t('home.suggestions.discover')}
        icon="spark"
        onPress={onDiscover}
        testID="home-suggestions-discover"
      />
    </View>
  );
};
