import type { ReactNode } from 'react';

export interface ProfileHeaderProps {
  // Already worded: the name, or «Без імені».
  name: string;
  avatarPath: string | null;
  bio?: string;
  // I1: the avatar opens the edit screen. Its label for screen readers.
  onAvatarPress?: () => void;
  avatarLabel?: string;
  // Buttons under the name: «Редагувати», «Друзі (N)», the friend button of I2.
  children?: ReactNode;
  testID?: string;
}
