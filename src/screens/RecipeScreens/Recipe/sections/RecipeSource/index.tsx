import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { RecipeSourceProps } from './types';

// D1 · «Джерело»: for a base recipe, where it comes from and on what terms
// (docs/02-architecture.md: source, author or link, licence, and that the text was changed).
export const RecipeSource = ({ lines }: RecipeSourceProps) => (
  <View style={styles.section} testID="recipe-source">
    {lines.map(line => (
      <StyledText key={line} variant="meta" secondary>
        {line}
      </StyledText>
    ))}
  </View>
);
