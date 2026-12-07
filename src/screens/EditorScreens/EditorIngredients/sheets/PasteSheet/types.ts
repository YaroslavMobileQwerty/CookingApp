import type { ParsedIngredientLine } from '~/domain/units/parse';

export interface PasteSheetProps {
  isOpen: boolean;
  // Reads the text into lines; the screen counts them for `editor_ingredients_pasted`.
  parse: (text: string) => ParsedIngredientLine[];
  onParsed: (lines: ParsedIngredientLine[]) => void;
  // «Додати N»: the lines that were read.
  onAdd: (lines: ParsedIngredientLine[]) => void;
  onDismiss: () => void;
}
