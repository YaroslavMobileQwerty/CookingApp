import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { usePersonPhotos } from '~/shared/api/queries/comments';
import { useProfile, useUnreadCount } from '~/shared/api/queries/people';
import { hitFromRecipe } from '~/shared/api/search';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useRecipeCardItems } from '~/shared/hooks/useRecipeCardItems';
import { track } from '~/shared/services/analytics';
import { profileLink, shareLink } from '~/shared/services/share';
import { useAuthStore } from '~/shared/store/auth';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { BellButton } from '~/widgets/BellButton';
import { ProfileHeader } from '~/widgets/ProfileHeader';
import { ProfileRecipes } from '~/widgets/ProfileRecipes';
import type { ProfilePhotoItem, ProfileTab } from '~/widgets/ProfileRecipes/types';

import styles from './styles';

// I1 · Мій профіль (docs/06-interactions/I-people.md). A guest sees the way to sign in and the
// settings; a signed-in person sees their profile, public recipes, friends and the bell.
export const ProfileScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const requireAccount = useAuthGate();
  const user = useAuthStore(state => state.user);
  const isMember = user !== null && !user.isAnonymous;
  const profile = useProfile('me');
  const photos = usePersonPhotos('me', isMember);
  const unread = useUnreadCount();
  const ownById = useOwnRecipesStore(state => state.byId);
  const addedAt = useOwnRecipesStore(state => state.addedAt);
  const [tab, setTab] = useState<ProfileTab>('recipes');

  // The recipes I show to everyone; they live on the device, so the list works offline.
  const publicHits = useMemo(
    () =>
      Object.values(ownById)
        .filter(recipe => recipe.visibility === 'public')
        .sort((a, b) => (addedAt[b.id] ?? 0) - (addedAt[a.id] ?? 0))
        .map(hitFromRecipe),
    [ownById, addedAt],
  );
  const recipes = useRecipeCardItems(publicHits);

  const openSettings = () => {
    track('settings_opened');
    router.push('/settings');
  };

  const openNotifications = () => {
    track('notifications_opened', { source: 'profile', unread_count: unread });
    router.push('/notifications');
  };

  const openEdit = () => {
    track('profile_edit_opened');
    router.push('/profile/edit');
  };

  const openFriends = () => {
    track('friends_opened', { source: 'profile' });
    router.push('/friends');
  };

  const share = () => {
    if (!user) return;
    track('profile_shared', { is_own: true });
    void shareLink({ message: t('profile.shareOwn'), url: profileLink(user.id) });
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
    track('profile_tab_changed', { tab: next, is_own: true });
  };

  const openRecipe = (id: string) => {
    track('profile_recipe_tapped', { recipe_id: id, is_own: true });
    router.push({ pathname: '/recipe/[id]', params: { id } });
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.title}>
        <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
          {t('profile.title')}
        </StyledText>
      </View>
      {isMember && (
        <BellButton
          hasUnread={unread > 0}
          label={t('profile.a11y.notifications')}
          unreadLabel={t('profile.a11y.notificationsUnread')}
          onPress={openNotifications}
          testID="profile-bell"
        />
      )}
      <IconButton
        icon="gear"
        accessibilityLabel={t('profile.a11y.settings')}
        onPress={openSettings}
        testID="profile-settings"
      />
    </View>
  );

  if (!isMember) {
    return (
      <Screen hasTopInset testID="screen-I1">
        {header}
        <View style={styles.guest}>
          <EmptyState
            icon="user"
            title={t('profile.guest.title')}
            message={t('profile.guest.text')}
            action={{
              label: t('profile.guest.signIn'),
              onPress: () => requireAccount('profile', () => undefined),
            }}
            testID="profile-guest"
          />
        </View>
      </Screen>
    );
  }

  if (profile.isError && !profile.data) {
    return (
      <Screen hasTopInset testID="screen-I1">
        {header}
        <View style={styles.guest}>
          <ErrorState
            icon="user"
            title={t('profile.loadFailed')}
            onRetry={() => void profile.refetch()}
            isRetrying={profile.isFetching}
            testID="profile-error"
          />
        </View>
      </Screen>
    );
  }

  const name = profile.data?.name ?? '';

  return (
    <Screen hasTopInset testID="screen-I1">
      {header}
      <ScrollView contentContainerStyle={styles.content}>
        <ProfileHeader
          name={name || t('people.noName')}
          avatarPath={profile.data?.avatarPath ?? null}
          bio={profile.data?.bio}
          onAvatarPress={openEdit}
          avatarLabel={t('profile.a11y.editAvatar')}
          testID="profile-header"
        >
          <Button
            label={t('profile.edit')}
            variant="secondary"
            size="md"
            icon="pen"
            onPress={openEdit}
            testID="profile-edit"
          />
          <Button
            label={t('profile.friends', { count: profile.data?.friendsCount ?? 0 })}
            variant="secondary"
            size="md"
            icon="people"
            onPress={openFriends}
            testID="profile-friends"
          />
          <Button
            label={t('profile.share')}
            variant="ghost"
            size="md"
            icon="share"
            onPress={share}
            testID="profile-share"
          />
        </ProfileHeader>
        {profile.data && !name && (
          <StyledText variant="meta" secondary isCentered testID="profile-add-name">
            {t('profile.addName')}
          </StyledText>
        )}
        <ProfileRecipes
          tab={tab}
          tabLabels={{ recipes: t('profile.tabs.recipes'), photos: t('profile.tabs.photos') }}
          onTabChange={changeTab}
          recipes={recipes}
          emptyText={tab === 'recipes' ? t('profile.empty.recipesOwn') : t('profile.empty.photos')}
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
          testID="profile-recipes"
        />
      </ScrollView>
    </Screen>
  );
};
