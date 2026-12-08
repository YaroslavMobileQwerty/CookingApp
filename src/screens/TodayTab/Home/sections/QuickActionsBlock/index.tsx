import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import type { IconName } from '~/shared/ui/icons/glyphs';

import styles from './styles';
import type { QuickActionsBlockProps } from './types';

interface ActionProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  testID: string;
}

const Action = ({ icon, label, onPress, testID }: ActionProps) => {
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      testID={testID}
    >
      <Icon name={icon} size={theme.metrics.iconButtonSmGlyph} intent="accent" />
      <View style={styles.label}>
        <StyledText variant="caption" semibold isCentered isLifted numberOfLines={2}>
          {label}
        </StyledText>
      </View>
    </Pressable>
  );
};

// B1 · «Швидкий таймер» and «Додати рецепт»: two equal buttons in a row, for everyone.
export const QuickActionsBlock = ({ onAddRecipe, onQuickTimer }: QuickActionsBlockProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root} testID="home-quick-actions">
      <Action
        icon="timer"
        label={t('home.quickActions.quickTimer')}
        onPress={onQuickTimer}
        testID="home-actions-quick-timer"
      />
      <Action
        icon="plus"
        label={t('home.quickActions.addRecipe')}
        onPress={onAddRecipe}
        testID="home-actions-add-recipe"
      />
    </View>
  );
};
