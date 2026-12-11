import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { PathCardProps } from './types';

// C3 · вхід: one path, written in its own dish ink, with a drawing on the right.
export const PathCard = ({ title, text, ink, art, onPress, testID }: PathCardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${text}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card(ink), pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.text}>
        <StyledText variant="titleMd" ink={ink}>
          {title}
        </StyledText>
        <StyledText variant="bodySm" secondary>
          {text}
        </StyledText>
        <View style={styles.start}>
          <StyledText variant="bodySm" bold ink={ink}>
            {t('discover.entry.start')}
          </StyledText>
          <Icon name="chev" size={theme.metrics.iconButtonSmGlyph} ink={ink} />
        </View>
      </View>
      <View style={styles.art}>{art}</View>
    </Pressable>
  );
};
