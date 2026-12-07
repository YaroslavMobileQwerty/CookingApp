export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps {
  // The person's display name; the avatar shows its first letter.
  name: string;
  size?: AvatarSize;
  // The person's photo; the letter shows while there is none.
  imageUri?: string;
  // Decorative by default: the name is usually printed next to it.
  accessibilityLabel?: string;
  testID?: string;
}
