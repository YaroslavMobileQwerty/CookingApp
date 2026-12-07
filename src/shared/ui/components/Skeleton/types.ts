export interface SkeletonProps {
  // The size of what is loading, from the theme (e.g. theme.metrics.listItem). Width defaults to
  // the full row.
  width?: number;
  height: number;
  isRound?: boolean;
  testID?: string;
}
