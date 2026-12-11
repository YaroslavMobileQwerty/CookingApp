import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles, { CHECK_ICON_SIZE, CHECK_STROKE_WIDTH, TITLE_CHEVRON_SIZE } from './styles';
import type { RecipePickCardProps } from './types';

const ICON_SHARE = 0.45;
const OPEN_ACTION = 'open';

// G2 · a recipe to pick (variant Б1, the board of 10.12.2026): the photo with the circle in its
// corner, the title with «›» and the time. A tap on the card chooses it or lets it go; a tap on the
// title opens the recipe. A chosen card shows its servings under a rule.
export const RecipePickCard = ({
  id,
  title,
  meta,
  process,
  coverPhoto,
  coverBlurhash,
  servings,
  onToggle,
  onOpen,
}: RecipePickCardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const isChosen = servings !== undefined;
  const variants = styles.useVariants({ isChosen });

  return (
    <View style={variants.card} testID={`shopping-add-card-${id}`}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={[title, meta].filter(Boolean).join(', ')}
        accessibilityState={{ checked: isChosen }}
        accessibilityActions={[{ name: OPEN_ACTION, label: t('shopping.add.openRecipe') }]}
        onAccessibilityAction={event => {
          if (event.nativeEvent.actionName === OPEN_ACTION) onOpen();
        }}
        onPress={onToggle}
        style={({ pressed }) => pressed && styles.pressed}
        testID={`shopping-add-recipe-${id}`}
      >
        <View style={styles.photo}>
          <RecipePhoto
            path={coverPhoto}
            isThumb
            blurhash={coverBlurhash}
            accessibilityLabel={title}
            fallback={
              <ProcessIcon process={process} size={theme.metrics.recipePickPhoto * ICON_SHARE} />
            }
            testID={`shopping-add-cover-${id}`}
          />
          <View style={styles.check}>
            <View style={variants.circle}>
              {isChosen && (
                <Icon
                  name="check"
                  size={CHECK_ICON_SIZE}
                  strokeWidth={CHECK_STROKE_WIDTH}
                  intent="onAccent"
                />
              )}
            </View>
          </View>
        </View>
        <View style={styles.body}>
          <Pressable
            accessible={false}
            hitSlop={theme.hitSlop.md}
            onPress={onOpen}
            style={({ pressed }) => [styles.title, pressed && styles.pressed]}
            testID={`shopping-add-open-${id}`}
          >
            <View style={styles.titleText}>
              <StyledText variant="bodyLg" semibold numberOfLines={2}>
                {title}
              </StyledText>
            </View>
            <Icon name="chev" size={TITLE_CHEVRON_SIZE} intent="secondary" />
          </Pressable>
          {meta && (
            <StyledText variant="meta" secondary numberOfLines={1}>
              {meta}
            </StyledText>
          )}
        </View>
      </Pressable>
      {servings && (
        <View style={styles.servings}>
          <StyledText variant="bodySm" secondary>
            {t('shopping.add.servings')}
          </StyledText>
          <Stepper
            value={String(servings.value)}
            caption={servings.caption}
            onDecrease={servings.onDecrease}
            onIncrease={servings.onIncrease}
            canDecrease={servings.canDecrease}
            canIncrease={servings.canIncrease}
            testID={`shopping-add-servings-${id}`}
          />
        </View>
      )}
    </View>
  );
};
