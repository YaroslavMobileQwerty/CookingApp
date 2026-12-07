import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { eventTypeOf, type NotificationTarget, targetOf } from '~/domain/notifications/feed';
import { useFriendAction, useMarkNotificationsRead } from '~/shared/api/mutations/people';
import { type FeedItem, PeopleError } from '~/shared/api/people';
import { useNotificationsFeed } from '~/shared/api/queries/people';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import {
  getNotificationsPermission,
  type NotificationsPermission,
  openAppSettings,
  requestNotificationsPermission,
} from '~/shared/services/notifications';
import { useAuthStore } from '~/shared/store/auth';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';

import { NotificationRow } from './sections/NotificationRow';
import styles from './styles';

const LOADING_ROWS = 4;

// I4 · Сповіщення (docs/06-interactions/I-people.md): comments, questions, answers, friend requests
// and «друг приготував твій рецепт», newest first.
export const NotificationsScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const runOnline = useOnlineAction();
  const showToast = useToastStore(state => state.show);
  const isMember = useAuthStore(state => state.user?.isAnonymous === false);
  const feed = useNotificationsFeed();
  const markRead = useMarkNotificationsRead();
  const friendAction = useFriendAction();
  const [permission, setPermission] = useState<NotificationsPermission | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const readPermission = useCallback(() => {
    getNotificationsPermission()
      .then(setPermission)
      .catch((error: unknown) => reportError(error, 'notifications.permission'));
  }, []);

  // Back from the system settings, the banner follows the new answer.
  useFocusEffect(readPermission);

  const items = feed.data ?? [];
  const unreadIds = items.filter(item => !item.isRead).map(item => item.id);

  const open = (target: NotificationTarget) => {
    switch (target.screen) {
      case 'comments':
        router.push({
          pathname: '/recipe/[id]/comments',
          params: target.commentId
            ? { id: target.recipeId, commentId: target.commentId }
            : { id: target.recipeId },
        });
        return;
      case 'user':
        router.push({ pathname: '/user/[id]', params: { id: target.userId } });
        return;
      case 'photos':
        router.push({
          pathname: '/recipe/[id]/photos',
          params: { id: target.recipeId, photoId: target.photoId },
        });
        return;
      case 'recipe':
        router.push({ pathname: '/recipe/[id]', params: { id: target.recipeId } });
    }
  };

  const tapItem = (item: FeedItem) => {
    track('notification_item_tapped', { type: eventTypeOf(item.kind) });
    if (!item.isRead) markRead.mutate([item.id]);
    const target = targetOf({
      kind: item.kind,
      actorId: item.actor?.id ?? null,
      recipeId: item.recipeId,
      targetId: item.targetId,
    });
    if (target) open(target);
  };

  const answer = (item: FeedItem, accept: boolean) => {
    const userId = item.actor?.id;
    if (!userId) return;
    runOnline('friends', () => {
      friendAction.mutate(
        { kind: 'answer', userId, accept },
        {
          onSuccess: () => {
            track('friend_request_answered', {
              target_user_id: userId,
              accepted: accept,
              source: 'notifications',
            });
            markRead.mutate([item.id]);
          },
          onError: error => {
            const code = error instanceof PeopleError ? error.code : 'failed';
            if (code === 'offline') {
              track('offline_action_blocked', { action: 'friends' });
              showToast(t('offline.actionBlocked'));
              return;
            }
            track('action_failed', { action: 'friends', error_code: code });
            showToast(t('people.failed'));
          },
        },
      );
    });
  };

  const markAll = () => {
    const count = unreadIds.length;
    runOnline('notifications', () => {
      markRead.mutate(undefined, {
        onSuccess: () => track('notifications_all_read', { count }),
        onError: () => showToast(t('people.failed')),
      });
    });
  };

  const refresh = async () => {
    setIsRefreshing(true);
    await feed.refetch();
    setIsRefreshing(false);
  };

  // A system question while it may still be asked; the app's settings page once it was refused.
  const enable = async () => {
    track('notifications_settings_opened', { source: 'notifications' });
    try {
      if (permission?.canAskAgain) {
        const status = await requestNotificationsPermission();
        track('notifications_permission_result', { permission_status: status });
      } else {
        await openAppSettings();
      }
    } catch (error) {
      reportError(error, 'notifications.enable');
    }
    readPermission();
  };

  const textOf = (item: FeedItem) =>
    t(`notifications.kinds.${item.kind}`, { name: item.actor?.name || t('notifications.someone') });

  const renderList = () => {
    // A guest has no feed yet: nobody can write to them.
    if (isMember && feed.isPending) {
      return (
        <View style={styles.loading} testID="notifications-loading">
          {Array.from({ length: LOADING_ROWS }, (_, index) => (
            <Skeleton key={index} height={theme.metrics.listItem} />
          ))}
        </View>
      );
    }
    if (feed.isError && !feed.data) {
      return (
        <View style={styles.state}>
          <ErrorState
            icon="bell"
            title={t('notifications.loadFailed')}
            onRetry={() => void feed.refetch()}
            isRetrying={feed.isFetching}
            testID="notifications-error"
          />
        </View>
      );
    }
    if (!isMember || items.length === 0) {
      return (
        <View style={styles.state}>
          <StyledText variant="body" secondary isCentered testID="notifications-empty">
            {t('notifications.empty')}
          </StyledText>
        </View>
      );
    }
    return (
      <View>
        {items.map((item, index) => (
          <NotificationRow
            key={item.id}
            text={textOf(item)}
            actorName={item.actor?.name || t('notifications.someone')}
            avatarPath={item.actor?.avatarPath ?? null}
            recipeTitle={item.recipeTitle}
            isRead={item.isRead}
            unreadLabel={t('notifications.a11y.unread')}
            onPress={() => tapItem(item)}
            answer={
              item.kind === 'friend_request' && !item.isRead && item.actor
                ? {
                    acceptLabel: t('userProfile.accept'),
                    declineLabel: t('userProfile.decline'),
                    onAnswer: accept => answer(item, accept),
                    isDisabled: friendAction.isPending,
                  }
                : undefined
            }
            hasDivider={index > 0}
            testID={`notification-${item.id}`}
          />
        ))}
      </View>
    );
  };

  return (
    <Screen hasTopInset testID="screen-I4">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={() => router.back()}
          testID="notifications-back"
        />
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
            {t('notifications.title')}
          </StyledText>
        </View>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void refresh()}
            tintColor={theme.colors.text.secondary}
            colors={[theme.colors.text.primary]}
          />
        }
        testID="notifications-list"
      >
        {permission && permission.status !== 'granted' && (
          <Card testID="notifications-banner">
            <View style={styles.banner}>
              <StyledText variant="body">{t('notifications.banner.text')}</StyledText>
              <Button
                label={t('notifications.banner.action')}
                size="md"
                variant="secondary"
                icon="bell"
                onPress={() => void enable()}
                testID="notifications-enable"
              />
            </View>
          </Card>
        )}
        {unreadIds.length > 0 && (
          <View style={styles.markAll}>
            <Button
              label={t('notifications.markAll')}
              size="md"
              variant="ghost"
              icon="check"
              onPress={markAll}
              isLoading={markRead.isPending}
              testID="notifications-mark-all"
            />
          </View>
        )}
        {renderList()}
      </ScrollView>
    </Screen>
  );
};
