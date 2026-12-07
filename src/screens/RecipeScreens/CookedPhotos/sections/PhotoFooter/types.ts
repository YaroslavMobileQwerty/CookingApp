export interface PhotoFooterProps {
  authorName: string;
  avatarPath: string | null;
  caption: string;
  likesCount: number;
  isLiked: boolean;
  labels: { like: string; more: string };
  onAuthor: () => void;
  onLike: () => void;
  onMore: () => void;
}
