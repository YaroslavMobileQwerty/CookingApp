import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { SuggestionsBlockProps } from './types';

// B1 · «Що приготувати сьогодні». Only the way into C3 so far: the selection of recipe cards and
// «Показати ще» wait for their rules (docs/owner-questions.md).
export const SuggestionsBlock = ({ onDiscover }: SuggestionsBlockProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root} testID="home-suggestions">
      <StyledText variant="overline" secondary accessibilityRole="header">
        {t('home.suggestions.title')}
      </StyledText>
      <ListItem
        title={t('home.suggestions.discover')}
        icon="spark"
        onPress={onDiscover}
        testID="home-suggestions-discover"
      />
    </View>
  );
};
