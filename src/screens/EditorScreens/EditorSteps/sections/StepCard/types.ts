import type { ReactNode } from 'react';

import type { Step } from '~/domain/recipe/types';
import type { RevealTarget } from '~/shared/ui/components/FormScroll/types';
import type { ProcessName } from '~/widgets/ProcessIcon/icons';

export interface StepCardProps {
  step: Step;
  index: number;
  handle: ReactNode;
  // The place's name and the icon drawn for it.
  placeLabel: string;
  placeIcon: ProcessName;
  durationText: string;
  ringText: string;
  reminderText: string;
  ingredientsText: string;
  dependenciesText: string;
  isFocused: boolean;
  // «Коротко» is empty after «Опублікувати».
  titleError?: string;
  cardRef?: RevealTarget;
  onChangeTitle: (title: string) => void;
  onChangeText: (text: string) => void;
  onChangeTimerLabel: (label: string) => void;
  onPhotoPress: () => void;
  onPlacePress: () => void;
  onDurationPress: () => void;
  onRingPress: () => void;
  onToggleAttention: (isActive: boolean) => void;
  onRemindersPress: () => void;
  onIngredientsPress: () => void;
  onDependenciesPress: () => void;
}
