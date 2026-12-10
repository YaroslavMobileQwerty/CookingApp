import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '~/shared/ui/icons/Icon';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles, { PEN_ICON_SIZE } from './styles';
import type { UnsureValueProps } from './types';

// E7 · a value the planner was unsure of: a dashed blue pill with a pen; a tap opens the small
// window.
export const UnsureValue = ({ text, onPress, testID }: UnsureValueProps) => {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityHint={t('editor.review.checkHint')}
      style={({ pressed }) => [styles.target, pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.pill}>
        <StyledText variant="caption" semibold accent>
          {text}
        </StyledText>
        <Icon name="pen" size={PEN_ICON_SIZE} intent="accent" />
      </View>
    </Pressable>
  );
};
