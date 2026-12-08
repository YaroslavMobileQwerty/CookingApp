import type { paperTheme } from './theme';

// The tab bar and the mini panel float over a tab's content, which scrolls under them: the last
// row must clear both. Read inside a stylesheet as `tabBarInset(theme, rt.insets.bottom)`.
export const tabBarInset = (theme: typeof paperTheme, insetBottom: number): number =>
  insetBottom + theme.metrics.tabBar + theme.metrics.miniPanel + theme.space.s24;
