export type OnboardingSlide = 'parallel' | 'notebook' | 'discover';

export interface OnboardingSceneProps {
  slide: OnboardingSlide;
  // The slide on screen: only it runs its clock. The screen remounts the scene when it comes into
  // view, so its entrance plays from the start on every swipe (A2 «Слайд»).
  isActive: boolean;
  testID?: string;
}
