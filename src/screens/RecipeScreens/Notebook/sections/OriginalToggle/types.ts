export interface OriginalToggleProps {
  // The short label on the pill.
  label: string;
  // What a tap does now: «Показати оригінал» or «Показати мої правки».
  accessibilityLabel: string;
  isOn: boolean;
  onPress: () => void;
  testID: string;
}
