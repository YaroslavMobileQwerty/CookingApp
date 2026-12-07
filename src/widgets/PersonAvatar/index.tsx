import { useAvatarUrl } from '~/shared/api/queries/people';
import { Avatar } from '~/shared/ui/components/Avatar';

import type { PersonAvatarProps } from './types';

// A person's avatar from the private `avatars` bucket (plan 4.3): the signed link is fetched and
// cached, and the first letter of the name shows until it arrives or when there is no photo.
export const PersonAvatar = ({
  name,
  avatarPath,
  size,
  accessibilityLabel,
  testID,
}: PersonAvatarProps) => {
  const url = useAvatarUrl(avatarPath);

  return (
    <Avatar
      name={name}
      size={size}
      imageUri={url.data ?? undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    />
  );
};
