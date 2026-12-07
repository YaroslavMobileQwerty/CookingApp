export interface RadioProps {
  isSelected: boolean;
  onSelect: () => void;
  // Visible text next to the circle; also its accessible name.
  label: string;
  isDisabled?: boolean;
  testID?: string;
}
