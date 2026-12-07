import type { Unit } from '~/domain/units/types';

export interface UnitSheetProps {
  isOpen: boolean;
  selected: Unit;
  labelOf: (unit: Unit) => string;
  onSelect: (unit: Unit) => void;
  onDismiss: () => void;
}
