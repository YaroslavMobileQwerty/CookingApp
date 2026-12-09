import type { Language } from '~/shared/i18n/languages';

export interface LanguageSheetProps {
  isOpen: boolean;
  selected: Language;
  onSelect: (language: Language) => void;
  onDismiss: () => void;
}
