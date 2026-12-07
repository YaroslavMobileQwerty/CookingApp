export interface ShoppingRowProps {
  id: string;
  name: string;
  // Display-ready amount; none when nothing says how much.
  quantity?: string;
  note?: string;
  // «з рецепта борщ»; none for a row typed by hand.
  sourceLabel?: string;
  isChecked: boolean;
  // Just added from G2: lit up for 2 s.
  isHighlighted: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onSources: () => void;
}
