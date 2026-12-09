export interface SegmentOption<TValue extends string> {
  value: TValue;
  label: string;
  // A count next to the label (I3 «Запити»); nothing at zero.
  badge?: number;
}

// ink: square segments, the chosen one graphite. accent: a pill, the chosen one a blue pill
// inside it (G1, the approved board of 08.12.2026).
export type SegmentTone = 'ink' | 'accent';

export interface SegmentedControlProps<TValue extends string> {
  options: readonly SegmentOption<TValue>[];
  selectedValue: TValue;
  onChange: (value: TValue) => void;
  tone?: SegmentTone;
  testID?: string;
}
