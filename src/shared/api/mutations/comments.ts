import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteComment,
  deleteCookedPhoto,
  markAnswer,
  type NewComment,
  postComment,
  postCookedPhoto,
  setCommentLike,
  setCookedPhotoLike,
} from '~/shared/api/comments';
import { keys } from '~/shared/api/keys';

// Comments and cooked photos (plan 4.4). Each change refreshes the lists that show it. None is
// queued: they need the network, and the screens say so.

export const usePostComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewComment) => postComment(input),
    // Lists, counts and the thread's replies all start with `comments`.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.comments.all }),
    retry: false,
  });
};

export const useDeleteComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; photoPath: string | null }) =>
      deleteComment(input.id, input.photoPath),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.comments.all }),
    retry: false,
  });
};

// The heart shows at once on the screen; the lists catch up after.
export const useCommentLike = () =>
  useMutation({
    mutationFn: (input: { id: string; liked: boolean }) => setCommentLike(input.id, input.liked),
    retry: false,
  });

export const useMarkAnswer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; threadId: string; marked: boolean }) =>
      markAnswer(input.id, input.marked),
    onSuccess: (_result, input) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.comments.replies(input.threadId) }),
        queryClient.invalidateQueries({ queryKey: keys.comments.all }),
      ]),
    retry: false,
  });
};

export const usePostCookedPhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { recipeId: string; photoUri: string; caption: string }) =>
      postCookedPhoto(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.cookedPhotos.all }),
    retry: false,
  });
};

export const useDeleteCookedPhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; photoPath: string }) =>
      deleteCookedPhoto(input.id, input.photoPath),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.cookedPhotos.all }),
    retry: false,
  });
};

export const useCookedPhotoLike = () =>
  useMutation({
    mutationFn: (input: { id: string; liked: boolean }) =>
      setCookedPhotoLike(input.id, input.liked),
    retry: false,
  });
