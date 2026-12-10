import type { ReactNode } from 'react';

export interface CoverPage {
  key: string;
  path: string;
  // «Моє · 10 грудня» over a photo I took on F7.
  tag?: string;
  // The caption I wrote to that photo, shown under the frame while it is on screen.
  caption?: string;
}

export interface RecipeCoverProps {
  pages: CoverPage[];
  // The recipe's title: every photo describes it.
  title: string;
  // What stands in the frame while a photo cannot be shown.
  fallback: ReactNode;
}
