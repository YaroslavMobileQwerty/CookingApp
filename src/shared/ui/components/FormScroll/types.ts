import type { ComponentRef, ReactNode, Ref, RefObject } from 'react';
import type { View } from 'react-native';

export interface FormScrollHandle {
  // Brings the target near the top, for the first error after a failed check (E4 «Опублікувати»).
  scrollToTarget: (target: RevealTarget) => void;
}

export interface FormScrollProps {
  children: ReactNode;
  ref?: Ref<FormScrollHandle>;
  testID?: string;
}

export type RevealTarget = RefObject<ComponentRef<typeof View> | null>;

export interface FormScrollContextValue {
  // Once the keyboard is up, scrolls until the target's bottom edge is above it.
  reveal: (target: RevealTarget) => void;
}
