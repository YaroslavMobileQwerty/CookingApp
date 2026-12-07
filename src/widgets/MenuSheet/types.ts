import type { IconName } from '~/shared/ui/icons/glyphs';

export interface MenuItem<TKey extends string> {
  key: TKey;
  label: string;
  icon?: IconName;
  isDanger?: boolean;
  // Shown but not pressable, with `subtitle` saying why («Рецепт приватний»).
  isDisabled?: boolean;
  subtitle?: string;
}

export interface MenuSheetProps<TKey extends string> {
  // The sheet's code for `screen_viewed` and `sheet_dismissed`.
  code: string;
  isOpen: boolean;
  title?: string;
  items: readonly MenuItem<TKey>[];
  onSelect: (key: TKey) => void;
  onDismiss: () => void;
  testID?: string;
}
