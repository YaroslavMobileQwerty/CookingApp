import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { QuickActionsBlockProps } from './types';

// B1 · «Швидкі дії». Shown when «Що можна зробити» is not, which holds the same actions (assumption).
export const QuickActionsBlock = ({ onAddRecipe, onQuickTimer }: QuickActionsBlockProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root} testID="home-quick-actions">
      <StyledText variant="overline" secondary accessibilityRole="header">
        {t('home.quickActions.title')}
      </StyledText>
      <View>
        <ListItem
          title={t('home.quickActions.addRecipe')}
          icon="plus"
          onPress={onAddRecipe}
          testID="home-actions-add-recipe"
        />
        <ListItem
          title={t('home.quickActions.quickTimer')}
          icon="timer"
          onPress={onQuickTimer}
          hasDivider
          testID="home-actions-quick-timer"
        />
      </View>
    </View>
  );
};
