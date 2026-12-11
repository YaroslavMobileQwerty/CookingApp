import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { DiscoverHeaderProps } from './types';

// The top of every screen of «Не знаю, що хочу» (C3–C5): «назад» and «×», the path's name in the
// accent blue, the title. Past the entry everything is in the app's blue (decision 11.12.2026).
export const DiscoverHeader = ({
  onBack,
  onClose,
  path,
  title,
  subtitle,
  testID,
}: DiscoverHeaderProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root} testID={testID}>
      <View style={styles.buttons}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={onBack}
          testID={testID ? `${testID}-back` : undefined}
        />
        {onClose && (
          <IconButton
            icon="close"
            accessibilityLabel={t('common.a11y.close')}
            onPress={onClose}
            testID={testID ? `${testID}-close` : undefined}
          />
        )}
      </View>
      {path && (
        <View style={styles.path}>
          <View style={styles.dot} />
          <StyledText variant="meta" semibold accent>
            {path}
          </StyledText>
        </View>
      )}
      {title && (
        <View style={styles.titles}>
          <StyledText variant="heading" accessibilityRole="header">
            {title}
          </StyledText>
          {subtitle && (
            <StyledText variant="caption" secondary>
              {subtitle}
            </StyledText>
          )}
        </View>
      )}
    </View>
  );
};
