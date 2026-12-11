import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Tag } from '~/shared/ui/components/Tag';
import { Icon } from '~/shared/ui/icons/Icon';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { ResultCardProps } from './types';

const ICON_SHARE = 0.55;

// C5 · one recipe in a row: the cover, the title, the time, then «Є все» or «Бракує: …» on one
// line. A recipe with something missing has the round cart on the right, which adds just that;
// once those products are in the shopping list, the cart is ticked and opens the list.
export const ResultCard = ({
  recipeId,
  title,
  meta,
  process,
  coverPhoto,
  coverBlurhash,
  missing,
  hasDivider,
  isInShopping,
  onOpenShopping,
  onOpen,
  onAddMissing,
}: ResultCardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const hasAll = missing.length === 0;
  const status = hasAll
    ? t('discover.results.hasAll')
    : t('discover.results.missing', { names: missing.join(', ') });
  return (
    <View style={[styles.row, hasDivider && styles.divider]} testID={`discover-result-${recipeId}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, meta, status].join(', ')}
        onPress={onOpen}
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
        testID={`discover-result-open-${recipeId}`}
      >
        <View style={styles.thumb}>
          <RecipePhoto
            path={coverPhoto}
            isThumb
            blurhash={coverBlurhash}
            accessibilityLabel={title}
            fallback={
              <ProcessIcon process={process} size={theme.metrics.photoThumb * ICON_SHARE} />
            }
          />
        </View>
        <View style={styles.lines}>
          <StyledText variant="body" semibold numberOfLines={2}>
            {title}
          </StyledText>
          <StyledText variant="meta" secondary numberOfLines={1}>
            {meta}
          </StyledText>
          {hasAll ? (
            <View style={styles.tag} testID={`discover-result-missing-${recipeId}`}>
              <Tag label={status} tone="soft" />
            </View>
          ) : (
            <StyledText
              variant="meta"
              secondary
              numberOfLines={1}
              testID={`discover-result-missing-${recipeId}`}
            >
              {status}
            </StyledText>
          )}
        </View>
      </Pressable>
      {hasAll && <View style={styles.cartPlace} />}
      {!hasAll && isInShopping && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('discover.results.inShopping')}
          accessibilityState={{ selected: true }}
          onPress={onOpenShopping}
          style={({ pressed }) => [styles.cart, styles.cartAdded, pressed && styles.pressed]}
          testID={`discover-result-in-shopping-${recipeId}`}
        >
          <Icon name="check" intent="onAccent" />
        </Pressable>
      )}
      {!hasAll && !isInShopping && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('discover.results.addMissing')}
          onPress={() => onAddMissing(recipeId)}
          style={({ pressed }) => [styles.cart, pressed && styles.pressed]}
          testID={`discover-result-add-${recipeId}`}
        >
          <Icon name="cart" intent="accent" />
        </Pressable>
      )}
    </View>
  );
};
