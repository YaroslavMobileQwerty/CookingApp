interface DottedRowBase {
  name: string;
  // Display-ready amount, formatted by ~/domain/units.
  quantity: string;
  // A row written by hand over the print (D1 · a rewritten recipe): blue handwriting.
  isHandwritten?: boolean;
  testID?: string;
}

export type DottedRowProps =
  | (DottedRowBase & { isChecked?: undefined; onToggle?: undefined })
  // A checklist row (shopping, «Що треба»): a checked item is struck through.
  | (DottedRowBase & { isChecked: boolean; onToggle: (isChecked: boolean) => void });
