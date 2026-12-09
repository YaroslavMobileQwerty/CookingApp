import type { DishInk } from '~/shared/ui/styles/intent';

export interface TagProps {
  label: string;
  ink?: DishInk;
  // soft: light blue with blue text (E3 · the parsed parts in «Маєш готовий список?»).
  tone?: 'ink' | 'success' | 'soft';
  testID?: string;
}
