import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { ContinueStripProps } from './types';

const ICON_SHARE = 0.45;

// B1 · «Продовжити»: recipes opened lately, a horizontal strip of up to six cards. A card opens
// D1; «×» takes it off the strip.
export const ContinueStrip = ({ cards, onOpen, onRemove }: ContinueStripProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  return (
    <View style={styles.section} testID="home-continue">
      <View style={styles.title}>
        <StyledText variant="titleSm" accessibilityRole="header">
          {t('home.continue.title')}
        </StyledText>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
      >
        {cards.map((card, index) => (
          <View key={card.recipeId} style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${card.title}, ${card.meta}`}
              onPress={() => onOpen(card.recipeId, index)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              testID={`home-continue-${card.recipeId}`}
            >
              <View style={styles.photo}>
                <RecipePhoto
                  path={card.coverPhoto}
                  isThumb
                  accessibilityLabel={card.title}
                  fallback={
                    <ProcessIcon
                      process={card.process}
                      size={theme.metrics.homeCardPhoto * ICON_SHARE}
                    />
                  }
                  testID={`home-continue-${card.recipeId}-cover`}
                />
              </View>
              <StyledText variant="bodySm" semibold numberOfLines={2}>
                {card.title}
              </StyledText>
              <StyledText variant="micro" secondary numberOfLines={1}>
                {card.meta}
              </StyledText>
            </Pressable>
            <View style={styles.remove}>
              <IconButton
                icon="close"
                size="xs"
                isOverPhoto
                accessibilityLabel={t('home.continue.remove', { title: card.title })}
                onPress={() => onRemove(card.recipeId)}
                testID={`home-continue-remove-${card.recipeId}`}
              />
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};
