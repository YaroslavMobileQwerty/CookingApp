import type { DishInk } from '~/shared/ui/styles/intent';

export interface TagProps {
  label: string;
  ink?: DishInk;
  tone?: 'ink' | 'success';
  testID?: string;
}
