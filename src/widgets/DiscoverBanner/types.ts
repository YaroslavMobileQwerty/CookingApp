export interface DiscoverBannerProps {
  onPress: () => void;
  // B1 draws it lower than C1 (the approved board of 08.12.2026).
  isCompact?: boolean;
  // The card; its credit line is `${testID}-credit`.
  testID: string;
}
