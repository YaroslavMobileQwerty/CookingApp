export interface UnsureValueProps {
  // Display-ready value the planner was unsure of.
  text: string;
  // Opens the small window where the value is kept or corrected.
  onPress: () => void;
  testID?: string;
}
