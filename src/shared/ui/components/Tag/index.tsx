import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { TagProps } from './types';

// A small filled label: «таймер 4 хв» in the dish's ink, or a green success mark.
export const Tag = ({ label, ink = 'first', tone = 'ink', testID }: TagProps) => {
  const variantStyles = styles.useVariants({ background: tone === 'success' ? 'success' : ink });

  return (
    <View style={variantStyles.tag} testID={testID}>
      <StyledText variant="tag" onAccent numberOfLines={1} isLifted>
        {label}
      </StyledText>
    </View>
  );
};
