import type { ComponentRef, Ref } from 'react';
import type { TextInput } from 'react-native';

import type { CommentKind } from '~/domain/community/comments';

export interface CommentComposerLabels {
  placeholder: string;
  kinds: Record<CommentKind, string>;
  attach: string;
  removePhoto: string;
  photo: string;
  send: string;
  cancelReply: string;
}

export interface CommentComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  kind: CommentKind;
  onKindChange: (kind: CommentKind) => void;
  // A photo chosen from the camera or the gallery, shown small above the field.
  photoUri: string | null;
  onAttach: () => void;
  onRemovePhoto: () => void;
  // «відповідь для …»: the field answers a record; the kind is the thread's then.
  replyLabel: string | null;
  onCancelReply: () => void;
  onFocus: () => void;
  onSend: () => void;
  canSend: boolean;
  maxLength: number;
  labels: CommentComposerLabels;
  inputRef: Ref<ComponentRef<typeof TextInput>>;
}
