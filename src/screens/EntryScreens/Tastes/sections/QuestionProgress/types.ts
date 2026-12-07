export interface QuestionProgressProps {
  total: number;
  // Zero-based index of the question on screen.
  current: number;
  accessibilityLabel: string;
}
