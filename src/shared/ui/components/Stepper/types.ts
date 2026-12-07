export interface StepperProps {
  // Display-ready value and its caption («2», «порції»).
  value: string;
  caption?: string;
  onDecrease: () => void;
  onIncrease: () => void;
  canDecrease?: boolean;
  canIncrease?: boolean;
  testID?: string;
}
