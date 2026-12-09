import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { PersonAvatar } from '~/widgets/PersonAvatar';

import styles from './styles';
import type { ProfileIdentityProps } from './types';

// I1 · the person (variant В, 08.12.2026): the avatar on the left with a blue pencil, the name by
// hand and the line about them. The avatar is the way to edit: there is no separate «Редагувати».
export const ProfileIdentity = ({
  name,
  avatarPath,
  bio,
  onEdit,
  editLabel,
  children,
}: ProfileIdentityProps) => {
  const { theme } = useUnistyles();

  return (
    <View style={styles.block} testID="profile-header">
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={editLabel}
          onPress={onEdit}
          style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
          testID="profile-edit"
        >
          <PersonAvatar name={name} avatarPath={avatarPath} size="lg" />
          <View style={styles.badge}>
            <Icon name="pen" size={theme.metrics.iconButtonSmGlyph} intent="onAccent" />
          </View>
        </Pressable>
        <View style={styles.lines}>
          <StyledText variant="heading" accessibilityRole="header" numberOfLines={2}>
            {name}
          </StyledText>
          {bio ? (
            <StyledText variant="bodySm" secondary>
              {bio}
            </StyledText>
          ) : null}
        </View>
      </View>
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
};
