// A record still on its way: «надсилається», then «не надіслано» with «Повторити» on an error.
export type CommentStatus = 'sent' | 'sending' | 'failed';

export interface CommentItemLabels {
  like: string;
  more: string;
  photo: string;
  sending: string;
  failed: string;
  retry: string;
  answer: string;
  // Only for a record that can be answered: a top-level one.
  reply?: string;
}

export interface CommentItemProps {
  // Already worded: the author's name, or «Без імені».
  authorName: string;
  avatarPath: string | null;
  body: string;
  // A stored photo, or a file still on the device while the record is being sent.
  photo: { path?: string | null; uri?: string | null } | null;
  likesCount: number;
  isLiked: boolean;
  // D3 «Позначити відповіддю»: the marked answer of a question.
  isAnswer?: boolean;
  // A reply sits indented under its thread.
  isReply?: boolean;
  status?: CommentStatus;
  labels: CommentItemLabels;
  onAuthor: () => void;
  onPhoto: () => void;
  onLike: () => void;
  onMore: () => void;
  onRetry: () => void;
  onReply?: () => void;
  testID?: string;
}
