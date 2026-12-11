export interface ProductHit {
  id: string;
  name: string;
  // The department it goes to, already in the reader's language.
  department: string;
  // Where the typed text sits in `name`; null when it matched through a synonym.
  range: readonly [number, number] | null;
  // Already in the list and not bought: a filled check instead of «+», and not added again.
  isAdded: boolean;
}

// The last row, «Додати «серветки»»: what was typed, as a product of one's own, to «Інше».
export interface CustomHit {
  name: string;
  // «Інше», already in the reader's language.
  department: string;
}

export interface ProductHitsProps {
  hits: readonly ProductHit[];
  onPick: (hit: ProductHit) => void;
  // Shown when nothing in the catalogue is exactly what was typed.
  custom?: CustomHit | null;
  onPickCustom?: (hit: CustomHit) => void;
  testID?: string;
}
