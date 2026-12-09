export interface StepperProps {
  // Display-ready value and its caption («2», «порції»).
  value: string;
  caption?: string;
  // «2 порції» on one line between the buttons, instead of the caption under the value (F1).
  isInline?: boolean;
  // Small «−» «+» circles and the bare number, for a row that already names the value (E2 «Порції»).
  isCompact?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  canDecrease?: boolean;
  canIncrease?: boolean;
  testID?: string;
}
