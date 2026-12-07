import type { AppTheme } from './theme';

// Shared vocabulary for colouring text and icons by role, so kit components never take a colour.
export type TextIntent =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'onAccent'
  | 'onInverse'
  | 'accentOnInverse'
  | 'success'
  | 'danger';

// Dish ink: the colour of a recipe by its place in the cooking session.
export type DishInk = keyof AppTheme['colors']['recipe'];

export const resolveTextColor = (theme: AppTheme, intent: TextIntent, ink?: DishInk): string =>
  ink ? theme.colors.recipe[ink] : theme.colors.text[intent];
