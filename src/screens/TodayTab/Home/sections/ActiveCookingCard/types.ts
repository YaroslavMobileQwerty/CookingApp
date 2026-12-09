import type { MiniPanelView } from '~/domain/cooking/view';

export interface ActiveCookingCardProps {
  view: MiniPanelView;
  // The dishes being cooked: «Макарони по-флотськи».
  title: string;
  onOpen: () => void;
  onAcknowledge: (stepId: string) => void;
  // One quick timer and nothing else: «Готово раніше» in place of «Повернутись».
  onFinishEarly?: () => void;
}
