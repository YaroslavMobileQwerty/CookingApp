import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import type { Relation } from '~/domain/people/profile';
import { ModerationError } from '~/shared/api/moderation';
import { useBlockUser } from '~/shared/api/mutations/moderation';
import {
  type FriendAction,
  useAcceptFriendInvite,
  useFriendAction,
} from '~/shared/api/mutations/people';
import { PeopleError } from '~/shared/api/people';
import { usePersonPhotos } from '~/shared/api/queries/comments';
import { useAuthorRecipes, useProfile } from '~/shared/api/queries/people';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { useRecipeCardItems } from '~/shared/hooks/useRecipeCardItems';
import { useRecipePreload } from '~/shared/hooks/useRecipePreload';
import { track } from '~/shared/services/analytics';
import { profileLink, shareLink } from '~/shared/services/share';
import { useAuthStore } from '~/shared/store/auth';
import { useReportStore } from '~/shared/store/report';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import type { MenuItem } from '~/widgets/MenuSheet/types';
import { OfflineBanner } from '~/widgets/OfflineBanner';
import { ProfileHeader } from '~/widgets/ProfileHeader';
import { ProfileRecipes } from '~/widgets/ProfileRecipes';
import type { ProfilePhotoItem, ProfileTab } from '~/widgets/ProfileRecipes/types';

import styles from './styles';

type MenuKey = 'share' | 'report' | 'block';
type Sheet = 'menu' | 'cancel' | 'remove' | 'block' | null;

const failureCode = (error: unknown): string =>
  error instanceof PeopleError || error instanceof ModerationError ? error.code : 'failed';

// I2 · Чужий профіль (docs/06-interactions/I-people.md). Opened from a recipe's author, I3, I4 or
// a link; `invite` is the token of J · «Посилання-запрошення в друзі».
export const UserProfileScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const { id = '', invite } = useLocalSearchParams<{ id: string; invite?: string }>();
  const myId = useAuthStore(state => state.user?.id);
  const requireAccount = useAuthGate();
  const runOnline = useOnlineAction();
  const showToast = useToastStore(state => state.show);
  const profile = useProfile(id);
  const authorRecipes = useAuthorRecipes(id, profile.data !== undefined && profile.data !== null);
  const photos = usePersonPhotos(id, profile.data !== undefined && profile.data !== null);
  const recipes = useRecipeCardItems(authorRecipes.data ?? []);
  useRecipePreload(recipes.map(recipe => recipe.id));
  const friendAction = useFriendAction();
  const acceptInvite = useAcceptFriendInvite();
  const block = useBlockUser();
  const [tab, setTab] = useState<ProfileTab>('recipes');
  const [sheet, setSheet] = useState<Sheet>(null);
  const handledInvite = useRef<string | undefined>(undefined);

  const isOwn = id === myId || profile.data?.relation === 'self';
  const name = profile.data?.name || t('people.noName');

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const failed = (error: unknown) => {
    const code = failureCode(error);
    if (code === 'offline') {
      track('offline_action_blocked', { action: 'friends' });
      showToast(t('offline.actionBlocked'));
      return;
    }
    track('action_failed', { action: 'friends', error_code: code });
    showToast(t('people.failed'));
  };

  // My own profile lives in the tab (I1).
  useEffect(() => {
    if (isOwn) router.replace('/profile');
  }, [isOwn, router]);

  // J · «Посилання-запрошення в друзі»: a guest signs in first (A4), then the inviter's request is
  // in front of them.
  useEffect(() => {
    if (!invite || handledInvite.current === invite) return;
    handledInvite.current = invite;
    requireAccount('friend_invite', () => {
      runOnline('friends', () => {
        acceptInvite.mutate(invite, {
          onSuccess: result => {
            if (!result) showToast(t('userProfile.invite.invalid'));
            else if (result.relation === 'friends') showToast(t('userProfile.invite.accepted'));
          },
          onError: failed,
        });
      });
    });
    // Once per token: the callbacks change every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invite]);

  const runFriendAction = (action: FriendAction, onDone: () => void) => {
    runOnline('friends', () => {
      friendAction.mutate(action, { onSuccess: onDone, onError: failed });
    });
  };

  const sendRequest = () => {
    requireAccount('friend_request', () =>
      runFriendAction({ kind: 'send', userId: id }, () =>
        track('friend_request_sent', { target_user_id: id, source: 'profile' }),
      ),
    );
  };

  const answer = (accept: boolean) =>
    runFriendAction({ kind: 'answer', userId: id, accept }, () =>
      track('friend_request_answered', { target_user_id: id, accepted: accept, source: 'profile' }),
    );

  const cancelRequest = () => {
    setSheet(null);
    runFriendAction({ kind: 'cancel', userId: id }, () =>
      track('friend_request_cancelled', { target_user_id: id }),
    );
  };

  const removeFriend = () => {
    setSheet(null);
    runFriendAction({ kind: 'remove', userId: id }, () =>
      track('friend_removed', { target_user_id: id }),
    );
  };

  const blockPerson = () => {
    setSheet(null);
    if (!myId) return;
    runOnline('block', () => {
      block.mutate(
        { blockerId: myId, blockedId: id },
        {
          onSuccess: () => {
            track('user_blocked', { target_user_id: id, source: 'profile' });
            showToast(t('people.block.done'));
            leave();
          },
          onError: error => {
            const code = failureCode(error);
            if (code === 'offline') {
              track('offline_action_blocked', { action: 'block' });
              showToast(t('offline.actionBlocked'));
              return;
            }
            track('action_failed', { action: 'block', error_code: code });
            showToast(t('people.failed'));
          },
        },
      );
    });
  };

  const selectMenu = (key: MenuKey) => {
    if (key === 'share') {
      setSheet(null);
      track('profile_shared', { is_own: false });
      void shareLink({ message: t('profile.shareOther', { name }), url: profileLink(id) });
    }
    if (key === 'report') {
      setSheet(null);
      track('report_opened', { target_kind: 'user', target_id: id });
      useReportStore.getState().open({ kind: 'user', id, userId: id }, leave);
    }
    if (key === 'block') setSheet('block');
  };

  // «Фото» → D4 on that photo (assumption: docs/06 name only the tab switch).
  const openPhoto = (photo: ProfilePhotoItem) => {
    track('cooked_photos_opened', { recipe_id: photo.recipeId, source: 'profile' });
    router.push({
      pathname: '/recipe/[id]/photos',
      params: { id: photo.recipeId, photoId: photo.id },
    });
  };

  const changeTab = (next: ProfileTab) => {
    if (next === tab) return;
    setTab(next);
    track('profile_tab_changed', { tab: next, is_own: false });
  };

  const openRecipe = (recipeId: string) => {
    track('profile_recipe_tapped', { recipe_id: recipeId, is_own: false });
    router.push({ pathname: '/recipe/[id]', params: { id: recipeId } });
  };

  const menuItems: MenuItem<MenuKey>[] = [
    { key: 'share', label: t('userProfile.menu.share'), icon: 'share' },
    { key: 'report', label: t('userProfile.menu.report'), icon: 'flag' },
    { key: 'block', label: t('userProfile.menu.block'), icon: 'lock', isDanger: true },
  ];

  const isBusy = friendAction.isPending || acceptInvite.isPending;

  const friendButton = (relation: Relation) => {
    switch (relation) {
      case 'none':
        return (
          <Button
            label={t('userProfile.add')}
            icon="plus"
            size="md"
            onPress={sendRequest}
            isLoading={isBusy}
            testID="user-profile-add"
          />
        );
      case 'sent':
        return (
          <Button
            label={t('userProfile.sent')}
            variant="secondary"
            size="md"
            icon="check"
            onPress={() => setSheet('cancel')}
            isLoading={isBusy}
            testID="user-profile-sent"
          />
        );
      case 'received':
        return (
          <View style={styles.answer}>
            <Button
              label={t('userProfile.accept')}
              size="md"
              onPress={() => answer(true)}
              isLoading={isBusy}
              testID="user-profile-accept"
            />
            <Button
              label={t('userProfile.decline')}
              variant="secondary"
              size="md"
              onPress={() => answer(false)}
              isDisabled={isBusy}
              testID="user-profile-decline"
            />
          </View>
        );
      case 'friends':
        return (
          <Button
            label={t('userProfile.friends')}
            variant="secondary"
            size="md"
            icon="people"
            onPress={() => setSheet('remove')}
            isLoading={isBusy}
            testID="user-profile-friends"
          />
        );
      case 'self':
        return null;
    }
  };

  const header = (
    <View style={styles.header}>
      <IconButton
        icon="back"
        accessibilityLabel={t('common.a11y.back')}
        onPress={leave}
        testID="user-profile-back"
      />
      <View style={styles.title} />
      {profile.data && (
        <IconButton
          icon="more"
          accessibilityLabel={t('profile.a11y.more')}
          onPress={() => setSheet('menu')}
          testID="user-profile-more"
        />
      )}
    </View>
  );

  let body;
  if (profile.isPending) {
    body = (
      <View style={styles.state}>
        <Skeleton height={theme.metrics.listItem} testID="user-profile-loading" />
      </View>
    );
  } else if (profile.isError) {
    body = (
      <View style={styles.state}>
        <ErrorState
          icon="user"
          title={t('profile.loadFailed')}
          onRetry={() => void profile.refetch()}
          isRetrying={profile.isFetching}
          testID="user-profile-error"
        />
      </View>
    );
  } else if (!profile.data) {
    body = (
      <View style={styles.state}>
        <EmptyState
          icon="user"
          title={t('profile.notFound')}
          action={{ label: t('userProfile.goBack'), onPress: leave }}
          testID="user-profile-not-found"
        />
      </View>
    );
  } else {
    body = (
      <ScrollView contentContainerStyle={styles.content}>
        <ProfileHeader
          name={name}
          avatarPath={profile.data.avatarPath}
          bio={profile.data.bio}
          testID="user-profile-header"
        >
          {friendButton(profile.data.relation)}
        </ProfileHeader>
        <ProfileRecipes
          tab={tab}
          tabLabels={{ recipes: t('profile.tabs.recipes'), photos: t('profile.tabs.photos') }}
          onTabChange={changeTab}
          recipes={recipes}
          isLoading={authorRecipes.isPending}
          emptyText={
            tab === 'recipes' ? t('profile.empty.recipesOther') : t('profile.empty.photos')
          }
          onRecipePress={openRecipe}
          photos={(photos.data ?? []).map(photo => ({
            id: photo.id,
            recipeId: photo.recipeId,
            path: photo.photoPath,
            label: t('cookedPhotos.a11y.photoBy', {
              name: photo.author.name || t('people.noName'),
            }),
          }))}
          isPhotosLoading={photos.isLoading}
          onPhotoPress={openPhoto}
          testID="user-profile-recipes"
        />
      </ScrollView>
    );
  }

  return (
    <Screen hasTopInset testID="screen-I2">
      {header}
      <OfflineBanner screen="I2" onPress={() => router.navigate('/book')} onTrack={track} />
      {body}
      <MenuSheet
        code="sheet_profile_menu"
        isOpen={sheet === 'menu'}
        items={menuItems}
        onSelect={selectMenu}
        onDismiss={() => setSheet(null)}
        testID="user-profile-menu"
      />
      <ConfirmSheet
        code="sheet_friend_cancel"
        isOpen={sheet === 'cancel'}
        title={t('userProfile.cancelRequest.title')}
        confirmLabel={t('userProfile.cancelRequest.confirm')}
        cancelLabel={t('userProfile.cancelRequest.cancel')}
        onConfirm={cancelRequest}
        onDismiss={() => setSheet(null)}
        testID="user-profile-cancel-confirm"
      />
      <ConfirmSheet
        code="sheet_friend_remove"
        isOpen={sheet === 'remove'}
        title={t('people.remove.title')}
        confirmLabel={t('people.remove.confirm')}
        cancelLabel={t('people.remove.cancel')}
        onConfirm={removeFriend}
        onDismiss={() => setSheet(null)}
        testID="user-profile-remove-confirm"
      />
      <ConfirmSheet
        code="sheet_block_confirm"
        isOpen={sheet === 'block'}
        title={t('people.block.title', { name })}
        message={t('people.block.message')}
        confirmLabel={t('people.block.confirm')}
        cancelLabel={t('people.block.cancel')}
        onConfirm={blockPerson}
        onDismiss={() => setSheet(null)}
        testID="user-profile-block-confirm"
      />
    </Screen>
  );
};
