import type { StepPlace } from '~/domain/recipe/draft';

export interface PlaceSheetProps {
  isOpen: boolean;
  selected: StepPlace;
  labelOf: (place: StepPlace) => string;
  onSelect: (place: StepPlace) => void;
  onDismiss: () => void;
}
