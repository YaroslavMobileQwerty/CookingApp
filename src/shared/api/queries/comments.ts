import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { type CommentKind, COMMENTS_PAGE } from '~/domain/community/comments';
import { useAuthStore } from '~/shared/store/auth';

import {
  getCommentCounts,
  listComments,
  listCookedPhotos,
  listFriendsCooked,
  listReplies,
  mediaUrl,
} from '~/shared/api/comments';
import { keys } from '~/shared/api/keys';

// Comments and cooked photos (plan 4.4). Reading needs no account: a guest sees what any reader
// sees. `enabled` is false for a recipe that is not on the server.

// D3: newest first, older ones by pages of 20 («Кінець списку»).
export const useComments = (recipeId: string, kind: CommentKind, enabled = true) =>
  useInfiniteQuery({
    queryKey: keys.comments.list(recipeId, kind),
    queryFn: ({ pageParam }) => listComments(recipeId, kind, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: lastPage =>
      lastPage.length < COMMENTS_PAGE ? undefined : lastPage[lastPage.length - 1]?.createdAt,
    enabled,
  });

// D3 «Показати відповіді (N)».
export const useReplies = (threadId: string, enabled: boolean) =>
  useQuery({
    queryKey: keys.comments.replies(threadId),
    queryFn: () => listReplies(threadId),
    enabled,
  });

// D1 «Усі коментарі (N)» and the D3 tabs.
export const useCommentCounts = (recipeId: string, enabled = true) =>
  useQuery({
    queryKey: keys.comments.counts(recipeId),
    queryFn: () => getCommentCounts(recipeId),
    enabled,
  });

// D4 and the D1 strip.
export const useRecipePhotos = (recipeId: string, enabled = true) =>
  useQuery({
    queryKey: keys.cookedPhotos.recipe(recipeId),
    queryFn: () => listCookedPhotos({ recipeId }),
    enabled,
  });

// I1 («me») and I2 «Фото».
export const usePersonPhotos = (authorId: string, enabled = true) =>
  useQuery({
    queryKey: keys.cookedPhotos.author(authorId),
    queryFn: () => listCookedPhotos({ authorId }),
    enabled,
  });

// B1 «Від друзів»: only for someone with an account.
export const useFriendsCooked = () => {
  const memberId = useAuthStore(state =>
    state.user && !state.user.isAnonymous ? state.user.id : undefined,
  );
  return useQuery({
    queryKey: keys.cookedPhotos.friends(memberId ?? ''),
    queryFn: listFriendsCooked,
    enabled: memberId !== undefined,
  });
};

// A signed link to a comment or cooked photo; it lives an hour, so it is fetched again before that.
export const useMediaUrl = (path: string | null | undefined) =>
  useQuery({
    queryKey: keys.cookedPhotos.media(path ?? ''),
    queryFn: () => mediaUrl(path ?? ''),
    enabled: Boolean(path),
    staleTime: 50 * 60 * 1000,
  });
