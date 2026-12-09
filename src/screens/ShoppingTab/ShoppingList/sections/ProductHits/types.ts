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

export interface ProductHitsProps {
  hits: readonly ProductHit[];
  onPick: (hit: ProductHit) => void;
  testID?: string;
}
