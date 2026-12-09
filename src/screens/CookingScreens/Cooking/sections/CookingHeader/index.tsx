import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CookingHeaderProps } from './types';

// F2 · Шапка: «×» (F6), the recipe or the current dish, «Усі кроки» (F5). A timers-only session
// has «назад» instead, which leaves without asking.
export const CookingHeader = ({
  title,
  ink,
  dishCaption,
  onClose,
  isBack = false,
  onPlan,
}: CookingHeaderProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.row}>
      <IconButton
        icon={isBack ? 'back' : 'close'}
        accessibilityLabel={isBack ? t('common.a11y.back') : t('cooking.header.exit')}
        onPress={onClose}
        testID={isBack ? 'cooking-back' : 'cooking-close'}
      />
      <View style={styles.title}>
        <StyledText
          variant="titleMd"
          ink={ink ?? 'first'}
          numberOfLines={1}
          accessibilityRole="header"
        >
          {title}
        </StyledText>
        {dishCaption && (
          <StyledText variant="meta" secondary numberOfLines={1}>
            {dishCaption}
          </StyledText>
        )}
      </View>
      {onPlan ? (
        <IconButton
          icon="list"
          accessibilityLabel={t('cooking.header.allSteps')}
          onPress={onPlan}
          testID="cooking-plan"
        />
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
};
