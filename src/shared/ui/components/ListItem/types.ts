import type { ReactNode } from 'react';

import type { IconName } from '~/shared/ui/icons/glyphs';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  // The leading icon in the accent colour (E1 «Як додати рецепт»), not the text colour.
  isIconAccent?: boolean;
  // A control on the right (a Toggle, a value). Replaces the chevron.
  trailing?: ReactNode;
  onPress?: () => void;
  isDanger?: boolean;
  // Rows are separated by a line between them only: pass true for every row but the first.
  hasDivider?: boolean;
  testID?: string;
}
