import type { Unit } from '~/domain/units/types';

// What is being written under a row.
export type RowDraft =
  | { kind: 'title'; title: string }
  | { kind: 'ingredient'; name: string; amountText: string; unit: Unit }
  | { kind: 'step'; text: string; minutesText: string }
  | { kind: 'note'; text: string };

export interface RowEditorProps {
  value: RowDraft;
  onChange: (value: RowDraft) => void;
  unitLabel: string;
  onUnitPress: () => void;
  canSubmit: boolean;
  onDone: () => void;
  onCancel: () => void;
  testID: string;
}
