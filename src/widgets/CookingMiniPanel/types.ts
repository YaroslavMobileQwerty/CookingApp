import type { MiniPanelView } from '~/domain/cooking/view';

export interface CookingMiniPanelProps {
  view: MiniPanelView;
  onPress: () => void;
  // F8 · «Кнопка підтвердження»: acknowledges the ringing timer without opening F2.
  onAcknowledge: (stepId: string) => void;
  testID?: string;
}
