import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';
import { PersonAvatar } from '~/widgets/PersonAvatar';

import styles from './styles';
import type { ProfileHeaderProps } from './types';

// The top of I1 and I2: avatar, name, a line about the person, and the buttons the screen passes.
export const ProfileHeader = ({
  name,
  avatarPath,
  bio,
  onAvatarPress,
  avatarLabel,
  children,
  testID,
}: ProfileHeaderProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isPressed });

  const avatar = <PersonAvatar name={name} avatarPath={avatarPath} size="lg" />;

  return (
    <View style={variantStyles.header} testID={testID}>
      {onAvatarPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={avatarLabel ?? name}
          onPress={onAvatarPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          style={variantStyles.avatar}
          testID={testID && `${testID}-avatar`}
        >
          {avatar}
        </Pressable>
      ) : (
        <View style={variantStyles.avatar}>{avatar}</View>
      )}
      <StyledText variant="titleMd" accessibilityRole="header" isCentered>
        {name}
      </StyledText>
      {bio ? (
        <StyledText variant="body" secondary isCentered>
          {bio}
        </StyledText>
      ) : null}
      {children && <View style={variantStyles.actions}>{children}</View>}
    </View>
  );
};
