import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { RecentlyCookedProps } from './types';

const ICON_SHARE = 0.6;

// H1 «Нещодавно готували» (variant В, 08.12.2026): the last cooked recipes, each once, and
// «Уся історія» to H3. The screen leaves it out while the history is empty.
export const RecentlyCooked = ({ dishes, onOpen, onOpenHistory }: RecentlyCookedProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  return (
    <View style={styles.block} testID="book-recent">
      <View style={styles.head}>
        <StyledText variant="titleSm" accessibilityRole="header" numberOfLines={1}>
          {t('book.recent.title')}
        </StyledText>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('book.recent.all')}
          hitSlop={theme.hitSlop.sm}
          onPress={onOpenHistory}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          testID="book-history"
        >
          <StyledText variant="tag" accent numberOfLines={1}>
            {t('book.recent.all')}
          </StyledText>
          <Icon name="chev" size={theme.metrics.iconButtonSmGlyph} intent="accent" />
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.strip}
        contentContainerStyle={styles.stripContent}
      >
        {dishes.map((dish, index) => (
          <Pressable
            key={dish.id}
            accessibilityRole="button"
            accessibilityLabel={`${dish.title}, ${dish.when}`}
            onPress={() => onOpen(dish, index)}
            style={({ pressed }) => [styles.dish, pressed && styles.pressed]}
            testID={`book-recent-${dish.recipeId}`}
          >
            <View style={styles.thumb}>
              <RecipePhoto
                path={dish.photo}
                isThumb
                accessibilityLabel={dish.title}
                fallback={
                  <ProcessIcon
                    process={dish.process}
                    size={theme.metrics.photoThumbSm * ICON_SHARE}
                  />
                }
              />
            </View>
            <View style={styles.lines}>
              <StyledText variant="caption" semibold numberOfLines={1}>
                {dish.title}
              </StyledText>
              <StyledText variant="micro" secondary numberOfLines={1}>
                {dish.when}
              </StyledText>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};
