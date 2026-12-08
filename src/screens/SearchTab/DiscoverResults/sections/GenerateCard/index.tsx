import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { GenerateCardProps } from './types';

const ICON_SHARE = 0.45;

// C5 · «Згенерувати рецепт із цих продуктів»: the first card of the list, laid out as a recipe
// card with the AI mark where a cover would be.
export const GenerateCard = ({ onPress }: GenerateCardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('discover.results.generate')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID="discover-generate"
    >
      <View style={styles.thumb}>
        <Icon name="spark" size={theme.metrics.photoThumb * ICON_SHARE} intent="accent" />
      </View>
      <View style={styles.lines}>
        <StyledText variant="body" semibold accent numberOfLines={2}>
          {t('discover.results.generate')}
        </StyledText>
        <StyledText variant="meta" secondary numberOfLines={2}>
          {t('discover.results.generateHint')}
        </StyledText>
      </View>
    </Pressable>
  );
};
