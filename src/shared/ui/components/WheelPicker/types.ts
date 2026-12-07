export interface WheelPickerOption {
  value: number;
  // Display-ready text of the row («05»).
  label: string;
  // What a screen reader says for this row, when the row alone is not enough («5 хв»).
  accessibilityLabel?: string;
}

export interface WheelPickerProps {
  // In ascending order: «increment» moves to the next option.
  options: readonly WheelPickerOption[];
  // A value between two options shows the nearest one.
  value: number;
  // Called once the wheel comes to rest on another option, and on each screen-reader step.
  onChange: (value: number) => void;
  // The wheel's name for screen readers.
  label: string;
  // The unit next to the wheel («хв»).
  caption?: string;
  testID?: string;
}
