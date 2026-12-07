import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { ProfileText } from '~/domain/people/profile';
import { useAuthStore } from '~/shared/store/auth';

import { keys } from '~/shared/api/keys';
import {
  acceptFriendInvite,
  answerFriendRequest,
  cancelFriendRequest,
  type CommunitySettings,
  createFriendInvite,
  deleteAccount,
  markNotificationsRead,
  removeAvatarFile,
  removeFriend,
  sendFriendRequest,
  unblockUser,
  updateCommunitySettings,
  updateProfile,
  uploadAvatar,
} from '~/shared/api/people';

// People (plan 4.3). Each change refreshes what shows it: the profile, the friends list and the
// feed, where a request also lives.

export type FriendAction =
  | { kind: 'send'; userId: string }
  | { kind: 'cancel'; userId: string }
  | { kind: 'answer'; userId: string; accept: boolean }
  | { kind: 'remove'; userId: string };

const runFriendAction = async (action: FriendAction): Promise<void> => {
  switch (action.kind) {
    case 'send':
      await sendFriendRequest(action.userId);
      return;
    case 'cancel':
      await cancelFriendRequest(action.userId);
      return;
    case 'answer':
      await answerFriendRequest(action.userId, action.accept);
      return;
    case 'remove':
      await removeFriend(action.userId);
  }
};

export const useFriendAction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: runFriendAction,
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.profile.all }),
        queryClient.invalidateQueries({ queryKey: keys.people.all }),
        queryClient.invalidateQueries({ queryKey: keys.notifications.all }),
        queryClient.invalidateQueries({ queryKey: keys.search.all }),
      ]);
    },
    retry: false,
  });
};

// J · «Посилання-запрошення в друзі»: the inviter's request appears on their profile and in I4.
export const useAcceptFriendInvite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => acceptFriendInvite(token),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.profile.all }),
        queryClient.invalidateQueries({ queryKey: keys.people.all }),
        queryClient.invalidateQueries({ queryKey: keys.notifications.all }),
      ]);
    },
    retry: false,
  });
};

// I3 «Запросити посиланням»: my token, the same for every share.
export const useCreateFriendInvite = () =>
  useMutation({
    mutationFn: () => createFriendInvite(),
    retry: false,
  });

export const useMarkNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: readonly string[]) => markNotificationsRead(ids),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.notifications.all }),
    retry: false,
  });
};

export interface ProfileEdit {
  text: ProfileText;
  // A new photo on the device, `null` to remove the avatar, `undefined` to keep it.
  avatarUri: string | null | undefined;
  currentAvatarPath: string | null;
}

// I1 «Зберегти»: the new photo goes up first, then the profile points at it; the old file goes.
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ text, avatarUri, currentAvatarPath }: ProfileEdit) => {
      const avatarPath =
        avatarUri === undefined
          ? currentAvatarPath
          : avatarUri === null
            ? null
            : await uploadAvatar(avatarUri);
      await updateProfile(text, avatarPath);
      if (currentAvatarPath && currentAvatarPath !== avatarPath) {
        await removeAvatarFile(currentAvatarPath).catch(() => undefined);
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.profile.all }),
    retry: false,
  });
};

export const useUnblock = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => unblockUser(userId),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.people.all }),
        queryClient.invalidateQueries({ queryKey: keys.profile.all }),
      ]);
    },
    retry: false,
  });
};

// A switch moves at once; a failed save puts it back.
export const useUpdateCommunitySettings = () => {
  const queryClient = useQueryClient();
  const userId = useAuthStore(state => state.user?.id ?? '');
  const key = keys.community.settings(userId);
  return useMutation({
    mutationFn: (patch: Partial<CommunitySettings>) => updateCommunitySettings(patch),
    onMutate: async (patch: Partial<CommunitySettings>) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<CommunitySettings>(key);
      if (previous) queryClient.setQueryData(key, { ...previous, ...patch });
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
    retry: false,
  });
};

export const useDeleteAccount = () =>
  useMutation({
    mutationFn: () => deleteAccount(),
    retry: false,
  });
