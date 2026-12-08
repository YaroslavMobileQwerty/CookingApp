// J1 · a mark drawn with a pen: the tick before a benefit, the arrow from the old price to the new.
export type PenMarkKind = 'tick' | 'arrow';

export interface PenMarkProps {
  kind: PenMarkKind;
  testID?: string;
}
