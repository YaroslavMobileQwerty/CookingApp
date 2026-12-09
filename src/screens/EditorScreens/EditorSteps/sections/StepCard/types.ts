import type { ReactNode } from 'react';

import type { Step } from '~/domain/recipe/types';
import type { RevealTarget } from '~/shared/ui/components/FormScroll/types';
import type { ProcessName } from '~/widgets/ProcessIcon/icons';

export interface StepCardProps {
  step: Step;
  index: number;
  handle: ReactNode;
  // Only one step is open for editing; the others are one row each (decision of 08.12.2026).
  isOpen: boolean;
  // The place's name, and «Сковорідка · 4 хв» for the folded row.
  placeLabel: string;
  // The place's icon on the «Де» chip, the same as in the «Де» sheet.
  placeProcess: ProcessName;
  summary: string;
  // «4 хв», or `undefined` without a timer.
  durationText?: string;
  ringText: string;
  // «Наступний крок чекає на таймер»: shown on a timed step that has a step after it.
  canWait: boolean;
  isWaiting: boolean;
  isFocused: boolean;
  // «Коротко» is empty after «Опублікувати».
  titleError?: string;
  cardRef?: RevealTarget;
  onOpen: () => void;
  onChangeTitle: (title: string) => void;
  onChangeText: (text: string) => void;
  onChangeTimerLabel: (label: string) => void;
  onPhotoPress: () => void;
  onPlacePress: () => void;
  onDurationPress: () => void;
  onRingPress: () => void;
  onToggleWaiting: (isOn: boolean) => void;
}
