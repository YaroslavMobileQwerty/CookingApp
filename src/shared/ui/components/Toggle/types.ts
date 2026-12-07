export interface ToggleProps {
  isOn: boolean;
  onToggle: (isOn: boolean) => void;
  // Required: the switch has no visible text of its own.
  accessibilityLabel: string;
  isDisabled?: boolean;
  testID?: string;
}
