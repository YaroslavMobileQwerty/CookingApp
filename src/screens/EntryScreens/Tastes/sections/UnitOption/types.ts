export interface UnitOptionProps {
  title: string;
  examples: string;
  isSelected: boolean;
  onSelect: () => void;
  testID?: string;
}
