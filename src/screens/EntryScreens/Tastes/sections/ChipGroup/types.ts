import type { ReactNode } from 'react';

import type { ChipTone } from '~/shared/ui/components/Chip/types';

export interface ChipGroupItem {
  key: string;
  label: string;
  isSelected: boolean;
}

export interface ChipGroupProps {
  title: string;
  items: readonly ChipGroupItem[];
  onToggle: (key: string) => void;
  tone?: ChipTone;
  // Placed after the chips, e.g. «Додати своє».
  children?: ReactNode;
  testID?: string;
}
