import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { GenerateCardProps } from './types';

// C5 · «Згенерувати рецепт із цих продуктів»: a dashed blue button under the last recipe, with
// the AI mark (canvas, block F).
export const GenerateCard = ({ onPress }: GenerateCardProps) => {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('discover.results.generate')}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      testID="discover-generate"
    >
      <Icon name="spark" intent="accent" />
      <View style={styles.label}>
        <StyledText variant="body" bold accent isCentered>
          {t('discover.results.generate')}
        </StyledText>
      </View>
    </Pressable>
  );
};
