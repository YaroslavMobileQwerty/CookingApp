// D3 · comments and questions, D4 · cooked photos (plan 4.4): the limits and the small rules the
// screens and the server share.

export const COMMENT_KINDS = ['comment', 'question'] as const;
export type CommentKind = (typeof COMMENT_KINDS)[number];

// D3 gives no limit for a comment (assumption); the server checks the same number.
export const COMMENT_MAX = 1000;
// D4 «екран підпису»: «поле до 140 символів». F7 uses the same field.
export const CAPTION_MAX = 140;
// D3 «Кінець списку»: older records load by pages.
export const COMMENTS_PAGE = 20;
// D1 «Спільнота»: how many records the preview shows.
export const COMMENTS_PREVIEW = 2;

// D3 «Надіслати»: «Неактивна, поки немає ні тексту, ні фото».
export const canSendComment = (body: string, hasPhoto: boolean): boolean =>
  body.trim().length > 0 || hasPhoto;

// D3 «Показати відповіді (N)»: the marked answer rises to the top of its thread; the rest keep
// their order, oldest first.
export const orderReplies = <T extends { isAnswer: boolean; createdAt: number }>(
  replies: readonly T[],
): T[] =>
  [...replies].sort((a, b) =>
    a.isAnswer === b.isAnswer ? a.createdAt - b.createdAt : a.isAnswer ? -1 : 1,
  );

// D3 «Серце» and D4 «Серце»: the tap shows at once; the count follows.
export const toggleLike = <T extends { isLiked: boolean; likesCount: number }>(item: T): T => ({
  ...item,
  isLiked: !item.isLiked,
  likesCount: Math.max(0, item.likesCount + (item.isLiked ? -1 : 1)),
});
