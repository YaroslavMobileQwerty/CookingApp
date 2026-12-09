import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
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
import { FEATURES } from '~/shared/config/features';
import { type Language, pickLanguage } from '~/shared/i18n/languages';
import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import {
  getNotificationsPermission,
  type NotificationsPermission,
  openAppSettings,
  requestNotificationsPermission,
} from '~/shared/services/notifications';
import { playOnce } from '~/shared/services/sound';
import { useAuthStore } from '~/shared/store/auth';
import { changeAppLanguage } from '~/shared/hooks/useAppLanguage';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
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
import { GeneralSettings } from './sections/GeneralSettings';
import { NotificationSettings } from './sections/NotificationSettings';
import type { CommunityNotificationKey } from './sections/NotificationSettings/types';
import { LanguageSheet } from './sheets/LanguageSheet';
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

const SECTIONS = [
  'account',
  'cooking',
  'notifications',
  'general',
  'blocked',
  'delete-account',
] as const;
type Section = (typeof SECTIONS)[number];

// Open to a signed-in person only, with or without the community (a block from I6 hides recipes
// either way). A guest opens «Акаунт» too: to sign in or to delete what they made.
const MEMBER_SECTIONS: readonly Section[] = ['blocked'];

// I5 · Налаштування (docs/06-interactions/I-people.md): the screens the settings groups of I1
// open. `/settings/account`, `/settings/cooking`, `/settings/notifications`, `/settings/general`,
// and from «Акаунт» `/settings/delete-account` and `/settings/blocked`. The list itself is on I1.
export const SettingsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const isLinked = useAuthStore(state => state.user?.isAnonymous === false);
  const tastes = usePreferencesStore(state => state.tastes);
  const setTastes = usePreferencesStore(state => state.setTastes);
  const cooking = usePreferencesStore(state => state.cooking);
  const setCookingSetting = usePreferencesStore(state => state.setCookingSetting);
  const setProcessSound = usePreferencesStore(state => state.setProcessSound);
  const account = useAccountDetails();
  const signOut = useSignOut();
  const runOnline = useOnlineAction();
  const requireAccount = useAuthGate();
  const community = useCommunitySettings();
  const updateCommunity = useUpdateCommunitySettings();
  const blocked = useBlocked();
  const unblock = useUnblock();
  const deleteAccount = useDeleteAccount();
  const [permission, setPermission] = useState<NotificationsPermission | null>(null);
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const asked = SECTIONS.find(known => known === section);
  const isOpen = asked !== undefined && (isLinked || !MEMBER_SECTIONS.includes(asked));
  // Nothing to show under an unknown address or to a guest: the hooks below still need a section.
  const current: Section = isOpen ? asked : 'general';
  const titles: Record<Section, string> = {
    account: t('settings.account.title'),
    cooking: t('settings.cooking.title'),
    general: t('settings.general.title'),
    notifications: t('settings.notifications.title'),
    blocked: t('settings.blocked.title'),
    'delete-account': t(isLinked ? 'settings.deleteAccount.title' : 'settings.deleteData.title'),
  };
  const units = useUnitSystem();
  const methods = (account.data?.methods ?? [])
    .map(method => t(`settings.account.methodNames.${method}`))
    .join(', ');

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

  const handleBlockedOpen = () => {
    track('settings_section_opened', { section: 'blocked' });
    router.push('/settings/blocked');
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
          setToast(t(isLinked ? 'settings.deleteAccount.failed' : 'settings.deleteData.failed'));
        },
      });
    });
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

  // The language picked here stays, whatever the phone's is (I5 · «Мова»); the copy switches at once.
  const language = pickLanguage([i18n.language]);
  const handleLanguageSelect = (picked: Language) => {
    setIsLanguageOpen(false);
    if (picked === language) return;
    changeAppLanguage(picked);
    track('setting_changed', { key: 'language', value: picked });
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

  if (!isOpen) return <Redirect href="/profile" />;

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
          <>
            <AccountDetails
              email={account.data?.email ?? null}
              methods={methods}
              isGuest={!isLinked}
              onSignIn={() => requireAccount('profile', () => undefined)}
              onSignOut={() => setIsSignOutOpen(true)}
              onDelete={handleDeleteOpen}
            />
            {isLinked && (
              <CommunityRows
                visibility={
                  FEATURES.community ? (community.data?.newRecipeVisibility ?? 'public') : undefined
                }
                onVisibilityChange={FEATURES.community ? handleVisibility : undefined}
                onBlocked={handleBlockedOpen}
              />
            )}
          </>
        )}
        {current === 'cooking' && (
          <CookingSettings
            settings={cooking}
            onChange={handleCookingSetting}
            onProcessSoundChange={handleProcessSound}
          />
        )}
        {current === 'general' && (
          <GeneralSettings
            units={units}
            languageName={t(`settings.languages.${language}`)}
            onUnitsChange={handleUnitsChange}
            onLanguage={() => setIsLanguageOpen(true)}
          />
        )}
        {current === 'notifications' && (
          <NotificationSettings
            timerNotifications={cooking.timerNotifications}
            onTimerNotificationsChange={handleTimerNotifications}
            community={FEATURES.community && isLinked ? community.data : undefined}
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
      </ScrollView>
      {toast && (
        <View style={styles.toast} pointerEvents="none">
          <Toast message={toast} testID="settings-toast" />
        </View>
      )}
      <LanguageSheet
        isOpen={isLanguageOpen}
        selected={language}
        onSelect={handleLanguageSelect}
        onDismiss={() => setIsLanguageOpen(false)}
      />
      <SignOutSheet
        isOpen={isSignOutOpen}
        isBusy={signOut.isPending}
        onConfirm={handleSignOut}
        onDismiss={() => setIsSignOutOpen(false)}
      />
    </Screen>
  );
};
