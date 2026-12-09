import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { useAccountDetails } from '~/shared/api/queries/account';
import { usePersonPhotos } from '~/shared/api/queries/comments';
import { useProfile, useUnreadCount } from '~/shared/api/queries/people';
import { hitFromRecipe } from '~/shared/api/search';
import { FEATURES } from '~/shared/config/features';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { useRecipeCardItems } from '~/shared/hooks/useRecipeCardItems';
import { useUnitSystem } from '~/shared/hooks/useUnitSystem';
import { pickLanguage } from '~/shared/i18n/languages';
import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import { isSubscriberNow, openSubscriptionManagement } from '~/shared/services/purchases';
import { profileLink, shareLink } from '~/shared/services/share';
import { useAuthStore } from '~/shared/store/auth';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { BellButton } from '~/widgets/BellButton';
import { ProfileRecipes } from '~/widgets/ProfileRecipes';
import type { ProfilePhotoItem, ProfileTab } from '~/widgets/ProfileRecipes/types';

import { ProfileIdentity } from './sections/ProfileIdentity';
import { SettingsGroups } from './sections/SettingsGroups';
import type { SettingsGroup, SettingsGroupRow } from './sections/SettingsGroups/types';
import styles from './styles';

// I1 · Профіль (docs/06-interactions/I-people.md): the profile and the settings on one screen
// (owner decision 08.12.2026), laid out as a notebook page (variant В). On top, the person, edited
// from the avatar (a guest sees the way to sign in); under it the settings groups, each opening
// its own screen of I5. `saved` comes back from A3 in edit mode.
// The bell, friends, sharing and the public recipes belong to the community and wait for it.
export const ProfileScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { saved } = useLocalSearchParams<{ saved?: string }>();
  const requireAccount = useAuthGate();
  const { openPaywall } = usePaywallGate();
  const user = useAuthStore(state => state.user);
  const isMember = user !== null && !user.isAnonymous;
  const hasCommunity = FEATURES.community && isMember;
  const profile = useProfile('me');
  const account = useAccountDetails();
  const photos = usePersonPhotos('me', hasCommunity);
  const unread = useUnreadCount();
  const units = useUnitSystem();
  const ownById = useOwnRecipesStore(state => state.byId);
  const addedAt = useOwnRecipesStore(state => state.addedAt);
  const [tab, setTab] = useState<ProfileTab>('recipes');
  const showToast = useToastStore(state => state.show);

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

  // Each save from A3 brings a new `saved` value, answered with «Збережено».
  useEffect(() => {
    if (saved) showToast(t('settings.saved'));
  }, [saved, showToast, t]);

  const methods = (account.data?.methods ?? [])
    .map(method => t(`settings.account.methodNames.${method}`))
    .join(', ');
  const groups: SettingsGroupRow[] = [
    {
      group: 'account',
      icon: 'user',
      title: t('settings.account.title'),
      subtitle: isMember ? (account.data?.email ?? methods) || undefined : undefined,
    },
    { group: 'tastes', icon: 'heart', title: t('settings.tastes') },
    { group: 'cooking', icon: 'timer', title: t('settings.cooking.title') },
    { group: 'notifications', icon: 'bell', title: t('settings.notifications.title') },
    {
      group: 'general',
      icon: 'globe',
      title: t('settings.general.title'),
      subtitle: t('settings.general.summary', {
        units: t(`entry.tastes.units.${units}`),
        language: t(`settings.languages.${pickLanguage([i18n.language])}`),
      }),
    },
    { group: 'subscription', icon: 'star', title: t('settings.subscription') },
  ];

  const openGroup = (group: SettingsGroup) => {
    track('settings_section_opened', { section: group });
    if (group === 'account') {
      // A guest's «Акаунт» has the way to sign in and «Видалити мої дані».
      router.push('/settings/account');
    } else if (group === 'tastes') {
      router.push({ pathname: '/tastes', params: { mode: 'edit' } });
    } else if (group === 'subscription') {
      // J1 without a subscription, the store's management with one (assumption).
      if (!isSubscriberNow()) openPaywall('settings');
      else openSubscriptionManagement().catch(error => reportError(error, 'profile.subscription'));
    } else {
      router.push(`/settings/${group}`);
    }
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

  const name = profile.data?.name ?? '';

  const person = !isMember ? (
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
  ) : profile.isError && !profile.data ? (
    <ErrorState
      icon="user"
      title={t('profile.loadFailed')}
      onRetry={() => void profile.refetch()}
      isRetrying={profile.isFetching}
      testID="profile-error"
    />
  ) : (
    <ProfileIdentity
      name={name || t('people.noName')}
      avatarPath={profile.data?.avatarPath ?? null}
      bio={profile.data?.bio}
      onEdit={openEdit}
      editLabel={t('profileEdit.title')}
    >
      {hasCommunity && (
        <Button
          label={t('profile.friends', { count: profile.data?.friendsCount ?? 0 })}
          variant="secondary"
          size="md"
          icon="people"
          onPress={openFriends}
          testID="profile-friends"
        />
      )}
      {hasCommunity && (
        <Button
          label={t('profile.share')}
          variant="ghost"
          size="md"
          icon="share"
          onPress={share}
          testID="profile-share"
        />
      )}
    </ProfileIdentity>
  );

  return (
    <Screen lined hasTopInset testID="screen-I1">
      <View style={styles.header}>
        <View style={styles.title}>
          <StyledText variant="titleLg" accessibilityRole="header" numberOfLines={1}>
            {t('profile.title')}
          </StyledText>
        </View>
        {hasCommunity && (
          <BellButton
            hasUnread={unread > 0}
            label={t('profile.a11y.notifications')}
            unreadLabel={t('profile.a11y.notificationsUnread')}
            onPress={openNotifications}
            testID="profile-bell"
          />
        )}
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {person}
        {hasCommunity && profile.data && !name && (
          <StyledText variant="meta" secondary isCentered testID="profile-add-name">
            {t('profile.addName')}
          </StyledText>
        )}
        <View style={styles.settings}>
          <StyledText variant="titleSm" accessibilityRole="header">
            {t('settings.title')}
          </StyledText>
          <SettingsGroups rows={groups} onOpen={openGroup} />
        </View>
        {hasCommunity && (
          <ProfileRecipes
            tab={tab}
            tabLabels={{ recipes: t('profile.tabs.recipes'), photos: t('profile.tabs.photos') }}
            onTabChange={changeTab}
            recipes={recipes}
            emptyText={
              tab === 'recipes' ? t('profile.empty.recipesOwn') : t('profile.empty.photos')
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
            testID="profile-recipes"
          />
        )}
      </ScrollView>
    </Screen>
  );
};
