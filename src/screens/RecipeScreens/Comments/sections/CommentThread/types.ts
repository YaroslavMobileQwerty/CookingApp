import type { ReactNode } from 'react';

import type { CommentKind } from '~/domain/community/comments';
import type { CommentRecord, CommentThread as Thread } from '~/shared/api/comments';
import type { CommentStatus } from '~/widgets/CommentItem/types';

// A record sent from this screen that the list does not have yet: «надсилається» until the server
// answers, «не надіслано» with «Повторити» after an error.
export interface PendingComment {
  localId: string;
  kind: CommentKind;
  body: string;
  photoUri: string | null;
  // The thread a reply belongs to.
  replyTo: string | null;
  status: Exclude<CommentStatus, 'sent'>;
}

// What a row of the list shows, whichever level it sits on.
export interface ThreadRecord {
  record: CommentRecord;
  kind: CommentKind;
  threadId: string;
  isReply: boolean;
  isAnswer: boolean;
}

export interface CommentThreadProps {
  thread: Thread;
  // Replies sent from this screen that the thread does not list yet.
  pending: readonly PendingComment[];
  isExpanded: boolean;
  onExpand: () => void;
  expandLabel: string;
  renderRecord: (item: ThreadRecord) => ReactNode;
  renderPending: (item: PendingComment) => ReactNode;
}
