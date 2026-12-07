import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';
import { PersonAvatar } from '~/widgets/PersonAvatar';

import styles from './styles';
import type { PersonRowProps } from './types';

// One person in a list: I3 friends, requests and search, I5 «Заблоковані». The avatar and name
// open the profile; the buttons on the right act on their own.
export const PersonRow = ({
  name,
  avatarPath,
  subtitle,
  trailing,
  onPress,
  hasDivider = false,
  testID,
}: PersonRowProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ hasDivider, isPressed });

  const person = (
    <>
      <PersonAvatar name={name} avatarPath={avatarPath} />
      <View style={variantStyles.text}>
        <StyledText variant="body" numberOfLines={1}>
          {name}
        </StyledText>
        {subtitle && (
          <StyledText variant="meta" secondary numberOfLines={1}>
            {subtitle}
          </StyledText>
        )}
      </View>
    </>
  );

  return (
    <View style={variantStyles.row} testID={testID}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={subtitle ? `${name}, ${subtitle}` : name}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          style={variantStyles.person}
          testID={testID && `${testID}-open`}
        >
          {person}
        </Pressable>
      ) : (
        <View style={variantStyles.person}>{person}</View>
      )}
      {trailing && <View style={variantStyles.trailing}>{trailing}</View>}
    </View>
  );
};
