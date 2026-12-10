import type { UncertainField } from '~/domain/ai/parallelize';

export interface ReviewValue {
  field: UncertainField;
  text: string;
}

export interface ReviewStepRowProps {
  // Display-ready number of the step.
  number: string;
  title: string;
  // The cookware the step happens on; absent while it is among `unsure`.
  track?: string;
  // The step's timer; absent for a step without one. Highlighted while the planner's doubt about
  // it has not been looked at.
  duration?: { text: string; isHighlighted: boolean };
  // The other values the planner was unsure of and the author has not looked at yet.
  unsure: readonly ReviewValue[];
  onValuePress: (field: UncertainField) => void;
  testID?: string;
}
