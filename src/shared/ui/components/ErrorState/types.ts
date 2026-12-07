import type { IconName } from '~/shared/ui/icons/glyphs';

export interface ErrorStateProps {
  icon: IconName;
  // A plain-language explanation of what did not load (J-system: «Екран або блок не завантажився»).
  title: string;
  message?: string;
  onRetry: () => void;
  // The retry request is in flight: the button shows a spinner.
  isRetrying?: boolean;
  testID?: string;
}
