import type { ReactNode } from 'react';

export interface PersonRowProps {
  // Already worded: the person's name, or «Без імені».
  name: string;
  avatarPath: string | null;
  subtitle?: string;
  // Buttons on the right («Прийняти», «Додати»). They are pressed apart from the row.
  trailing?: ReactNode;
  // The row opens the person's profile.
  onPress?: () => void;
  // Rows are separated by a line between them only: pass true for every row but the first.
  hasDivider?: boolean;
  testID?: string;
}
