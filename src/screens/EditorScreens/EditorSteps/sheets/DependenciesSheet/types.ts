export interface DependencyOption {
  id: string;
  label: string;
  // Waits for this step already, so picking it would make a loop.
  isDisabled: boolean;
}

export interface DependenciesSheetProps {
  isOpen: boolean;
  options: DependencyOption[];
  selected: string[];
  onToggle: (stepId: string, isSelected: boolean) => void;
  onDismiss: () => void;
}
