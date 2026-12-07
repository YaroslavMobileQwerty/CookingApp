import type { UncertainField } from '~/domain/ai/parallelize';

export interface ReviewValue {
  field: UncertainField;
  text: string;
  // Unsure and not looked at yet: highlighted, and a tap opens the small window.
  isHighlighted: boolean;
}

export interface ReviewStepRowProps {
  index: number;
  title: string;
  values: ReviewValue[];
  onValuePress: (field: UncertainField) => void;
  testID?: string;
}
