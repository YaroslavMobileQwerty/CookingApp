export interface CommunityPhotoProps {
  // The photo's path in the private `community-media` bucket; a signed link is fetched for it.
  path?: string | null;
  // A file on the device instead, while the record is still being sent.
  uri?: string | null;
  // The side of the square, from the theme or measured by the screen.
  size: number;
  // A photo shown whole on a dark ground (the full-screen viewer) instead of a cropped square.
  isContained?: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
  testID?: string;
}
