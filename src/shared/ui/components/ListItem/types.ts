import type { ReactNode } from 'react';

import type { IconName } from '~/shared/ui/icons/glyphs';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  // A control on the right (a Toggle, a value). Replaces the chevron.
  trailing?: ReactNode;
  onPress?: () => void;
  isDanger?: boolean;
  // Rows are separated by a line between them only: pass true for every row but the first.
  hasDivider?: boolean;
  testID?: string;
}
