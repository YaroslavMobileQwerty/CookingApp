import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ReviewStepRowProps } from './types';

// E7 · one step with the values the planner set; the unsure ones are highlighted.
export const ReviewStepRow = ({
  index,
  title,
  values,
  onValuePress,
  testID,
}: ReviewStepRowProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.row} testID={testID}>
      <StyledText variant="bodyLg" semibold>
        {t('editor.review.stepTitle', { index: index + 1, title })}
      </StyledText>
      <View style={styles.values}>
        {values.map(value => {
          const variantStyles = styles.useVariants({ isHighlighted: value.isHighlighted });
          return (
            <Pressable
              key={value.field}
              onPress={value.isHighlighted ? () => onValuePress(value.field) : undefined}
              disabled={!value.isHighlighted}
              accessibilityRole="button"
              accessibilityState={{ disabled: !value.isHighlighted }}
              accessibilityHint={value.isHighlighted ? t('editor.review.checkHint') : undefined}
              style={variantStyles.value}
              testID={`${testID}-${value.field}`}
            >
              <StyledText variant="caption" accent={value.isHighlighted}>
                {value.text}
              </StyledText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
