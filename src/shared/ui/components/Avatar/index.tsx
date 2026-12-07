import { Image, View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles, { LETTER_VARIANT } from './styles';
import type { AvatarProps } from './types';

export const Avatar = ({
  name,
  size = 'md',
  imageUri,
  accessibilityLabel,
  testID,
}: AvatarProps) => {
  const variantStyles = styles.useVariants({ size });

  const letter = Array.from(name.trim())[0]?.toLocaleUpperCase() ?? '';

  return (
    <View
      style={variantStyles.circle}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      testID={testID}
    >
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={variantStyles.image}
          testID={testID && `${testID}-image`}
        />
      ) : (
        <View style={variantStyles.letter}>
          <StyledText variant={LETTER_VARIANT[size]} bold accent isCentered>
            {letter}
          </StyledText>
        </View>
      )}
    </View>
  );
};
