import type { ComponentRef, Ref } from 'react';
import type { View } from 'react-native';

export interface PostcardProps {
  recipeId: string;
  title: string;
  // The photo of the result taken here; without it the frame offers to take one.
  photoUri: string | undefined;
  rating: number | undefined;
  onRate: (rating: number) => void;
  onPhoto: () => void;
  // The card itself, without the tilt: what «Поділитись» turns into a picture.
  cardRef?: Ref<ComponentRef<typeof View>>;
}
