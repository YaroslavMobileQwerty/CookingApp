import type { WindowRect } from './types';

export interface MenuBounds {
  // The gap between the row and the card.
  gap: number;
  // Room the card leaves at the host's top and bottom edges (safe area included).
  top: number;
  bottom: number;
}

// The card's top, from the top of the host: under the row when it fits there, otherwise over the
// row, and never into the top room.
export const placeMenu = (
  anchor: WindowRect,
  host: WindowRect,
  menuHeight: number,
  bounds: MenuBounds,
): number => {
  const rowTop = anchor.y - host.y;
  const below = rowTop + anchor.height + bounds.gap;
  if (below + menuHeight + bounds.bottom <= host.height) return below;
  return Math.max(bounds.top, rowTop - bounds.gap - menuHeight);
};
