import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import type { ProcessGroup } from '~/domain/cooking/process';
import type { CookingSettingKey } from '~/domain/cooking/settings';
import type { UnitSystem } from '~/domain/tastes/options';
import {
  useDeleteAccount,
  useUnblock,
  useUpdateCommunitySettings,
} from '~/shared/api/mutations/people';
import { useSignOut } from '~/shared/api/mutations/signOut';
import type { FeedActor, RecipeVisibilityDefault } from '~/shared/api/people';
import { useBlocked, useCommunitySettings } from '~/shared/api/queries/people';
import { useAccountDetails } from '~/shared/api/queries/account';
import { pickLanguage } from '~/shared/i18n/languages';
import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import {
  getNotificationsPermission,
  type NotificationsPermission,
  openAppSettings,
  requestNotificationsPermission,
} from '~/shared/services/notifications';
import { isSubscriberNow, openSubscriptionManagement } from '~/shared/services/purchases';
import { playOnce } from '~/shared/services/sound';
import { useAuthStore } from '~/shared/store/auth';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { useUnitSystem } from '~/shared/hooks/useUnitSystem';
import { usePreferencesStore } from '~/shared/store/preferences';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Toast } from '~/shared/ui/components/Toast';

import { AccountDetails } from './sections/AccountDetails';
import { BlockedList } from './sections/BlockedList';
import { CommunityRows } from './sections/CommunityRows';
import { CookingSettings } from './sections/CookingSettings';
import { DeleteAccount } from './sections/DeleteAccount';
import { NotificationSettings } from './sections/NotificationSettings';
import type { CommunityNotificationKey } from './sections/NotificationSettings/types';
import { SettingsList } from './sections/SettingsList';
import { SignOutSheet } from './sheets/SignOutSheet';
import styles from './styles';

// How long «Збережено» stays. Unconfirmed: the docs give a time only for a toast with an action.
const TOAST_VISIBLE_MS = 3000;

// `setting_changed.key` for each I5 timer switch.
const SETTING_KEYS: Record<CookingSettingKey, string> = {
  timerSound: 'timer_sound',
  repeatAlarm: 'repeat_alarm',
  soundInSilent: 'sound_in_silent',
  vibration: 'vibration',
  keepAwake: 'keep_awake',
  timerNotifications: 'timer_notifications',
};

// `setting_changed.key` for the I5 community switches.
const COMMUNITY_KEYS: Record<CommunityNotificationKey, string> = {
  notifyComments: 'notify_comments',
  notifyFriends: 'notify_friends',
};

type Section = 'list' | 'account' | 'notifications' | 'blocked' | 'delete-account';

// I5 · Налаштування (docs/06-interactions/I-people.md). `/settings` is the list; `/settings/account`,
// `/settings/notifications`, `/settings/blocked` and `/settings/delete-account` the subscreens.
// `saved` comes back from A3 in edit mode.
export const SettingsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { section, saved } = useLocalSearchParams<{ section?: string; saved?: string }>();
  const isLinked = useAuthStore(state => state.user?.isAnonymous === false);
  const tastes = usePreferencesStore(state => state.tastes);
  const setTastes = usePreferencesStore(state => state.setTastes);
  const cooking = usePreferencesStore(state => state.cooking);
  const setCookingSetting = usePreferencesStore(state => state.setCookingSetting);
  const setProcessSound = usePreferencesStore(state => state.setProcessSound);
  const account = useAccountDetails();
  const signOut = useSignOut();
  const { openPaywall } = usePaywallGate();
  const runOnline = useOnlineAction();
  const community = useCommunitySettings();
  const updateCommunity = useUpdateCommunitySettings();
  const blocked = useBlocked();
  const unblock = useUnblock();
  const deleteAccount = useDeleteAccount();
  const [permission, setPermission] = useState<NotificationsPermission | null>(null);
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // The `saved` value already answered with «Збережено»; each save from A3 brings a new one.
  const [shownSaved, setShownSaved] = useState<string>();

  const current: Section =
    section === 'notifications'
      ? 'notifications'
      : isLinked && (section === 'account' || section === 'blocked' || section === 'delete-account')
        ? section
        : 'list';
  const titles: Record<Section, string> = {
    list: t('settings.title'),
    account: t('settings.account.title'),
    notifications: t('settings.notifications.title'),
    blocked: t('settings.blocked.title'),
    'delete-account': t('settings.deleteAccount.title'),
  };
  const units = useUnitSystem();
  const methods = (account.data?.methods ?? [])
    .map(method => t(`settings.account.methodNames.${method}`))
    .join(', ');

  if (saved && saved !== shownSaved) {
    setShownSaved(saved);
    setToast(t('settings.saved'));
  }

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), TOAST_VISIBLE_MS);
    return () => clearTimeout(timeout);
  }, [toast]);

  const readPermission = useCallback(() => {
    if (current !== 'notifications') return;
    getNotificationsPermission()
      .then(setPermission)
      .catch((error: unknown) => reportError(error, 'settings.permission'));
  }, [current]);

  // Back from the system settings, «Увімкнути» follows the new answer.
  useFocusEffect(readPermission);

  const openSection = (next: 'notifications' | 'blocked') => {
    track('settings_section_opened', { section: next });
    router.push(`/settings/${next}`);
  };

  const handleTimerNotifications = (value: boolean) =>
    handleCookingSetting('timerNotifications', value);

  // A switch that lives on the server needs the network; it moves at once and goes back on failure.
  const handleCommunityNotification = (key: CommunityNotificationKey, value: boolean) => {
    runOnline('settings', () => {
      updateCommunity.mutate(
        { [key]: value },
        {
          onSuccess: () =>
            track('setting_changed', { key: COMMUNITY_KEYS[key], value: value ? 'on' : 'off' }),
          onError: () => setToast(t('settings.saveFailed')),
        },
      );
    });
  };

  // «Нові рецепти бачать»: acts on recipes created after the change.
  const handleVisibility = (value: RecipeVisibilityDefault) => {
    if (value === community.data?.newRecipeVisibility) return;
    runOnline('settings', () => {
      updateCommunity.mutate(
        { newRecipeVisibility: value },
        {
          onSuccess: () => track('setting_changed', { key: 'new_recipe_visibility', value }),
          onError: () => setToast(t('settings.saveFailed')),
        },
      );
    });
  };

  // «Увімкнути»: the system question while it may still be asked, the app's settings after.
  const handleEnableNotifications = async () => {
    track('notifications_settings_opened', { source: 'settings' });
    try {
      if (permission?.canAskAgain) {
        const status = await requestNotificationsPermission();
        track('notifications_permission_result', { permission_status: status });
      } else {
        await openAppSettings();
      }
    } catch (error) {
      reportError(error, 'settings.enableNotifications');
    }
    readPermission();
  };

  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const handleUnblock = (person: FeedActor) => {
    runOnline('block', () => {
      setUnblockingId(person.id);
      unblock.mutate(person.id, {
        onSuccess: () => track('user_unblocked', { target_user_id: person.id }),
        onError: () => setToast(t('people.failed')),
        onSettled: () => setUnblockingId(null),
      });
    });
  };

  const handleDeleteOpen = () => {
    track('account_deletion_opened');
    router.push('/settings/delete-account');
  };

  // «Видалити назавжди»: the account and everything in it go; the device starts over at A1.
  const handleDelete = () => {
    runOnline('account', () => {
      deleteAccount.mutate(undefined, {
        onSuccess: () => {
          track('account_deleted');
          signOut.mutate(undefined, {
            onSettled: () => {
              router.dismissAll();
              router.replace('/welcome');
            },
          });
        },
        onError: error => {
          reportError(error, 'settings.deleteAccount');
          setToast(t('settings.deleteAccount.failed'));
        },
      });
    });
  };

  const handleAccount = () => {
    track('settings_section_opened', { section: 'account' });
    // A guest has no account to show yet: «Акаунт» is where they sign in (A4).
    if (isLinked) router.push('/settings/account');
    else router.push('/sign-in');
  };

  const handleTastes = () => {
    track('settings_section_opened', { section: 'tastes' });
    router.push({ pathname: '/tastes', params: { mode: 'edit' } });
  };

  const handleUnitsChange = (value: UnitSystem) => {
    if (value === units) return;
    setTastes({ ...tastes, units: value });
    track('setting_changed', { key: 'units', value });
  };

  const handleCookingSetting = (key: CookingSettingKey, value: boolean) => {
    setCookingSetting(key, value);
    track('setting_changed', { key: SETTING_KEYS[key], value: value ? 'on' : 'off' });
  };

  // Turning a process sound on plays it once (I5, assumption).
  const handleProcessSound = (group: ProcessGroup, value: boolean) => {
    setProcessSound(group, value);
    if (value) playOnce(group);
    track('setting_changed', { key: `process_sound_${group}`, value: value ? 'on' : 'off' });
  };

  // The language lives in the system settings of the app; `useLanguageChange` reports the change.
  const handleLanguage = () => {
    openAppSettings().catch(error => reportError(error, 'settings.language'));
  };

  // «Підписка»: J1 without a subscription, the store's management with one (assumption).
  const handleSubscription = () => {
    track('settings_section_opened', { section: 'subscription' });
    if (!isSubscriberNow()) {
      openPaywall('settings');
      return;
    }
    openSubscriptionManagement().catch(error => reportError(error, 'settings.subscription'));
  };

  const handleSignOut = () => {
    signOut.mutate(undefined, {
      onSuccess: () => {
        track('signed_out');
        setIsSignOutOpen(false);
        // A new empty account starts at A4, with the tabs under it.
        router.dismissAll();
        router.push('/sign-in');
      },
      onError: error => {
        reportError(error, 'settings.signOut');
        setIsSignOutOpen(false);
        setToast(t('settings.signOut.failed'));
      },
    });
  };

  return (
    <Screen hasBottomInset testID="screen-I5">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={() => router.back()}
          testID="settings-back"
        />
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
            {titles[current]}
          </StyledText>
        </View>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {current === 'account' && (
          <AccountDetails
            email={account.data?.email ?? null}
            methods={methods}
            onSignOut={() => setIsSignOutOpen(true)}
            onDelete={handleDeleteOpen}
          />
        )}
        {current === 'notifications' && (
          <NotificationSettings
            timerNotifications={cooking.timerNotifications}
            onTimerNotificationsChange={handleTimerNotifications}
            community={isLinked ? community.data : undefined}
            onCommunityChange={handleCommunityNotification}
            isSystemOff={permission !== null && permission.status !== 'granted'}
            onEnable={() => void handleEnableNotifications()}
          />
        )}
        {current === 'blocked' && (
          <BlockedList
            people={blocked.data}
            isLoading={blocked.isPending}
            isError={blocked.isError}
            isRetrying={blocked.isFetching}
            onRetry={() => void blocked.refetch()}
            onUnblock={handleUnblock}
            busyId={unblockingId}
          />
        )}
        {current === 'delete-account' && (
          <DeleteAccount
            onConfirm={handleDelete}
            isBusy={deleteAccount.isPending || signOut.isPending}
          />
        )}
        {current === 'list' && (
          <>
            <SettingsList
              accountSubtitle={isLinked ? (account.data?.email ?? methods) || undefined : undefined}
              units={units}
              languageName={t(`settings.languages.${pickLanguage([i18n.language])}`)}
              onAccount={handleAccount}
              onTastes={handleTastes}
              onUnitsChange={handleUnitsChange}
              onLanguage={handleLanguage}
              onSubscription={handleSubscription}
            />
            <CookingSettings
              settings={cooking}
              onChange={handleCookingSetting}
              onProcessSoundChange={handleProcessSound}
            />
            <CommunityRows
              isMember={isLinked}
              visibility={community.data?.newRecipeVisibility ?? 'public'}
              onNotifications={() => openSection('notifications')}
              onVisibilityChange={handleVisibility}
              onBlocked={() => openSection('blocked')}
            />
          </>
        )}
      </ScrollView>
      {toast && (
        <View style={styles.toast} pointerEvents="none">
          <Toast message={toast} testID="settings-toast" />
        </View>
      )}
      <SignOutSheet
        isOpen={isSignOutOpen}
        isBusy={signOut.isPending}
        onConfirm={handleSignOut}
        onDismiss={() => setIsSignOutOpen(false)}
      />
    </Screen>
  );
};
