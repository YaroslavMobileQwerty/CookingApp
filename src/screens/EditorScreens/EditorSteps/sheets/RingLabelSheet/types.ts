import type { RingPreset } from '~/domain/recipe/draft';

export interface RingLabelSheetProps {
  isOpen: boolean;
  ringLabel: string | undefined;
  // The preset calls in the recipe's language.
  presetLabel: (preset: RingPreset) => string;
  onSet: (ringLabel: string, isCustom: boolean) => void;
  onDismiss: () => void;
}
