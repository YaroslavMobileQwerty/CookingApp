export interface PreviewItem {
  key: string;
  // «цибуля — 4 шт».
  label: string;
  // «разом із «Борщ» · 4 шт», «уже в списку · разом 6 шт».
  detail?: string;
  isSelected: boolean;
}

export interface ShoppingPreviewSheetProps {
  isOpen: boolean;
  items: readonly PreviewItem[];
  onToggle: (key: string, isSelected: boolean) => void;
  onSubmit: () => void;
  onDismiss: () => void;
}
