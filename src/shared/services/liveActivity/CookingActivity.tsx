import type { CookingActivityFactory } from './types';

// Live Activity is iOS only (F-cooking.md, «Лише на одній платформі»); Android shows the ongoing
// notification instead. The iOS layout is in `CookingActivity.ios.tsx`.
export const createCookingActivity = (): CookingActivityFactory | null => null;
