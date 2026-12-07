import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { QuickStartBlockProps } from './types';

// B1 · «Що можна зробити» for someone new (decision of 05.12.2026).
export const QuickStartBlock = ({
  onAddRecipe,
  onDiscover,
  onQuickTimer,
  onShopping,
}: QuickStartBlockProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root} testID="home-quick-start">
      <StyledText variant="overline" secondary accessibilityRole="header">
        {t('home.quickStart.title')}
      </StyledText>
      <View>
        <ListItem
          title={t('home.quickStart.addRecipe')}
          icon="plus"
          onPress={onAddRecipe}
          testID="home-quick-add-recipe"
        />
        <ListItem
          title={t('home.quickStart.discover')}
          icon="spark"
          onPress={onDiscover}
          hasDivider
          testID="home-quick-discover"
        />
        <ListItem
          title={t('home.quickStart.quickTimer')}
          icon="timer"
          onPress={onQuickTimer}
          hasDivider
          testID="home-quick-timer"
        />
        <ListItem
          title={t('home.quickStart.shopping')}
          icon="cart"
          onPress={onShopping}
          hasDivider
          testID="home-quick-shopping"
        />
      </View>
    </View>
  );
};
