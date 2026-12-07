import type { IconName } from '~/shared/ui/icons/glyphs';

export interface StateAction {
  label: string;
  onPress: () => void;
  isLoading?: boolean;
}

export interface EmptyStateProps {
  // An interface icon from the canvas, drawn large in the circle.
  icon: IconName;
  title: string;
  message?: string;
  // Absent where the docs give the state no button (H3 «Порожня історія»).
  action?: StateAction;
  // A quieter second way out (J2: «Написати перший» · «Знайти рецепти»).
  secondaryAction?: StateAction;
  testID?: string;
}
