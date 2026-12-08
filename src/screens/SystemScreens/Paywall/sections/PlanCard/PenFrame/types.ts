import type { ReactNode } from 'react';

// J1 · a pen stroke over text: `circle` goes round it without crossing it, `strike` crosses it out.
export type PenFrameMark = 'circle' | 'strike';

export interface PenFrameProps {
  mark: PenFrameMark;
  children: ReactNode;
  testID?: string;
}
