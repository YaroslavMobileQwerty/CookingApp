import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

import type { IconName } from '~/shared/ui/icons/glyphs';

// Where a view sits in the window, as `measureInWindow` reports it.
export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// The tapped line the card opens next to.
export type MenuAnchor = RefObject<ComponentRef<typeof View> | null>;

export interface RowMenuItem {
  label: string;
  icon: IconName;
  onPress: () => void;
  testID: string;
}

export interface RowMenuProps {
  // The card opens under it, or over it when there is no room below. Until both are measured the
  // items are there but not shown.
  anchor: MenuAnchor;
  items: RowMenuItem[];
  onDismiss: () => void;
  testID: string;
}
