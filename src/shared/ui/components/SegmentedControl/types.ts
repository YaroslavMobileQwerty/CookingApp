export interface SegmentOption<TValue extends string> {
  value: TValue;
  label: string;
  // A count next to the label (I3 «Запити»); nothing at zero.
  badge?: number;
}

export interface SegmentedControlProps<TValue extends string> {
  options: readonly SegmentOption<TValue>[];
  selectedValue: TValue;
  onChange: (value: TValue) => void;
  testID?: string;
}
