import type { DepartmentId } from '~/domain/shopping/departments';

export interface DepartmentSheetProps {
  isOpen: boolean;
  selected: DepartmentId;
  onSelect: (department: DepartmentId) => void;
  onDismiss: () => void;
}
