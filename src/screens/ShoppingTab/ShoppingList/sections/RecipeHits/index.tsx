import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { RecipeHit, RecipeHitsProps } from './types';

const ICON_SHARE = 0.6;

interface HitRowProps {
  hit: RecipeHit;
  hasDivider: boolean;
  onOpen: (hit: RecipeHit) => void;
  onAdd: (hit: RecipeHit) => void;
  testID?: string;
}

const HitRow = ({ hit, hasDivider, onOpen, onAdd, testID }: HitRowProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const variantStyles = styles.useVariants({ hasDivider, isAdded: hit.isAdded });

  return (
    <View style={variantStyles.row} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('shopping.dock.recipeOpenLabel', { title: hit.title })}
        onPress={() => onOpen(hit)}
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
        testID={testID && `${testID}-open`}
      >
        <View style={styles.thumb}>
          <RecipePhoto
            path={hit.coverPhoto}
            isThumb
            accessibilityLabel={hit.title}
            fallback={
              <ProcessIcon process={hit.process} size={theme.metrics.photoThumbSm * ICON_SHARE} />
            }
          />
        </View>
        <View style={styles.title}>
          <StyledText variant="body" numberOfLines={2}>
            {hit.title}
          </StyledText>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(
          hit.isAdded ? 'shopping.dock.recipeAddedLabel' : 'shopping.dock.recipeAddLabel',
          { title: hit.title },
        )}
        accessibilityState={{ disabled: hit.isAdded, selected: hit.isAdded }}
        disabled={hit.isAdded}
        onPress={() => onAdd(hit)}
        style={({ pressed }) => [styles.add, pressed && styles.pressed]}
        testID={testID && `${testID}-add`}
      >
        <View style={variantStyles.mark}>
          <Icon
            name="check"
            size={theme.metrics.iconButtonSmGlyph}
            intent={hit.isAdded ? 'onAccent' : 'accent'}
          />
        </View>
      </Pressable>
    </View>
  );
};

// G1 «Рецепт у результатах»: what the «Рецепт» field found, each with its photo (its process
// without one). The photo and the title open the recipe; the check on the right puts its
// ingredients into the list and stays filled while they are there.
export const RecipeHits = ({ hits, onOpen, onAdd, testID }: RecipeHitsProps) => (
  <View testID={testID}>
    {hits.map((hit, index) => (
      <HitRow
        key={hit.id}
        hit={hit}
        hasDivider={index > 0}
        onOpen={onOpen}
        onAdd={onAdd}
        testID={testID ? `${testID}-${hit.id}` : undefined}
      />
    ))}
  </View>
);
