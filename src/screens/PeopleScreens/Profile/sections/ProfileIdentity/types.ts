import type { ReactNode } from 'react';

export interface ProfileIdentityProps {
  name: string;
  avatarPath: string | null;
  bio?: string;
  // The avatar with its pencil: the edit screen.
  onEdit: () => void;
  editLabel: string;
  // The community's buttons, while it is on.
  children?: ReactNode;
}
