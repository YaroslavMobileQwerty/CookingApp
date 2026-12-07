import type { AvatarSize } from '~/shared/ui/components/Avatar/types';

export interface PersonAvatarProps {
  name: string;
  // The avatar's path in the private bucket; the letter shows without one.
  avatarPath: string | null;
  size?: AvatarSize;
  accessibilityLabel?: string;
  testID?: string;
}
