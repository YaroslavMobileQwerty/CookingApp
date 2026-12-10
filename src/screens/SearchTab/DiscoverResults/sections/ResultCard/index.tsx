import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { RecipeCard } from '~/widgets/RecipeCard';

import styles from './styles';
import type { ResultCardProps } from './types';

// C5 · one recipe: the card opens D1; under it «є все» or «бракує: …» with «Додати в покупки».
export const ResultCard = ({
  recipeId,
  title,
  meta,
  process,
  coverPhoto,
  coverBlurhash,
  missing,
  onOpen,
  onAddMissing,
}: ResultCardProps) => {
  const { t } = useTranslation();
  const hasAll = missing.length === 0;
  return (
    <View style={styles.root} testID={`discover-result-${recipeId}`}>
      <RecipeCard
        title={title}
        meta={meta}
        process={process}
        coverPhoto={coverPhoto}
        coverBlurhash={coverBlurhash}
        hasDivider={false}
        onPress={onOpen}
        testID={`discover-result-open-${recipeId}`}
      />
      <View style={styles.footer}>
        <View style={styles.status}>
          <StyledText
            variant="meta"
            accent={hasAll}
            secondary={!hasAll}
            testID={`discover-result-missing-${recipeId}`}
          >
            {hasAll
              ? t('discover.results.hasAll')
              : t('discover.results.missing', { names: missing.join(', ') })}
          </StyledText>
        </View>
        {!hasAll && (
          <Button
            label={t('discover.results.addMissing')}
            variant="secondary"
            size="md"
            icon="cart"
            onPress={() => onAddMissing(recipeId)}
            testID={`discover-result-add-${recipeId}`}
          />
        )}
      </View>
    </View>
  );
};
