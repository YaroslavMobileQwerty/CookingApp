import type { track } from '~/shared/services/analytics';

export interface OfflineBannerProps {
  // The screen code it sits on, for `offline_banner_tapped {screen}`.
  screen: string;
  // «Немає мережі» leads to «Моя книга».
  onPress: () => void;
  onTrack: typeof track;
}
