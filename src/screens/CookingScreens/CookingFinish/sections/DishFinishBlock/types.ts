import type { ComponentRef, Ref } from 'react';
import type { View } from 'react-native';

import type { DishInk } from '~/shared/ui/styles/intent';

export interface DishFinishBlockProps {
  recipeId: string;
  // The dish's title on the postcard.
  dishTitle: string;
  // Shown over the block only when several dishes were cooked.
  title?: string;
  ink: DishInk;
  rating: number | undefined;
  photoUri: string | undefined;
  // Notes written here, oldest first.
  notes: string[];
  // The note field is open for this dish: the postcard folds into a row over it.
  isComposing: boolean;
  cardRef?: Ref<ComponentRef<typeof View>>;
  onRate: (rating: number) => void;
  onPhoto: () => void;
  onComposeNote: () => void;
  onSaveNote: (text: string) => void;
  onCancelNote: () => void;
  // Several dishes: each block has its own «Поділитись»; with one it stands at the bottom.
  onShare?: () => void;
}
