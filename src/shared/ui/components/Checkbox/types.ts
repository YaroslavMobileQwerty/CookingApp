export interface CheckboxProps {
  isChecked: boolean;
  onToggle: (isChecked: boolean) => void;
  // Visible text next to the box; also its accessible name.
  label: string;
  isDisabled?: boolean;
  testID?: string;
}
