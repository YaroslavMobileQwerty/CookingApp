export interface ShoppingItemSheetProps {
  isOpen: boolean;
  name: string;
  amountText: string;
  // Shown under the amount when it cannot be read.
  amountError?: string;
  unitLabel: string;
  departmentLabel: string;
  note: string;
  onAmountText: (text: string) => void;
  onNote: (text: string) => void;
  onUnit: () => void;
  onDepartment: () => void;
  onSave: () => void;
  onDelete: () => void;
  onDismiss: () => void;
}
