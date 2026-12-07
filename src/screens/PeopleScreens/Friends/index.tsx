import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { PEOPLE_QUERY_MIN } from '~/domain/people/profile';
import {
  type FriendAction,
  useCreateFriendInvite,
  useFriendAction,
} from '~/shared/api/mutations/people';
import { type FriendRow, type Person, PeopleError } from '~/shared/api/people';
import { useFriends, usePeopleSearch } from '~/shared/api/queries/people';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { track } from '~/shared/services/analytics';
import { profileLink, shareLink } from '~/shared/services/share';
import { useAuthStore } from '~/shared/store/auth';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { PersonRow } from '~/widgets/PersonRow';
import { SwipeToDelete } from '~/widgets/SwipeToDelete';

import styles from './styles';

type FriendsTab = 'friends' | 'requests';

const LOADING_ROWS = 3;

// I3 · Друзі (docs/06-interactions/I-people.md): friends and requests, people found by name, and
// the personal invite link.
export const FriendsScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  // B1 «Знайди друзів» opens the screen on the people search.
  const { search: startSearch } = useLocalSearchParams<{ search?: string }>();
  const runOnline = useOnlineAction();
  const requireAccount = useAuthGate();
  const showToast = useToastStore(state => state.show);
  const friends = useFriends();
  const friendAction = useFriendAction();
  const createInvite = useCreateFriendInvite();
  const [tab, setTab] = useState<FriendsTab>('friends');
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const search = usePeopleSearch(submitted);
  const [removing, setRemoving] = useState<FriendRow | null>(null);
  // A swipe left open behind a cancelled confirmation closes again with a fresh row.
  const [swipeReset, setSwipeReset] = useState(0);
  const trackedSearch = useRef<string | null>(null);

  const rows = friends.data ?? [];
  const friendRows = rows.filter(row => row.relation === 'friends');
  const received = rows.filter(row => row.relation === 'received');
  const sent = rows.filter(row => row.relation === 'sent');
  const isSearching = submitted.length >= PEOPLE_QUERY_MIN;

  useEffect(() => {
    if (!isSearching || !search.data || trackedSearch.current === submitted) return;
    trackedSearch.current = submitted;
    track('people_searched', {
      query_length: submitted.length,
      results_count: search.data.length,
    });
  }, [isSearching, search.data, submitted]);

  const failed = (error: unknown) => {
    const code = error instanceof PeopleError ? error.code : 'failed';
    if (code === 'offline') {
      track('offline_action_blocked', { action: 'friends' });
      showToast(t('offline.actionBlocked'));
      return;
    }
    track('action_failed', { action: 'friends', error_code: code });
    showToast(t('people.failed'));
  };

  const runFriendAction = (action: FriendAction, onDone: () => void) => {
    runOnline('friends', () => {
      friendAction.mutate(action, { onSuccess: onDone, onError: failed });
    });
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    if (value.trim().length === 0) setSubmitted('');
  };

  const submitSearch = () => {
    const typed = query.trim();
    if (typed.length < PEOPLE_QUERY_MIN) return;
    runOnline('friends', () => {
      trackedSearch.current = null;
      setSubmitted(typed);
    });
  };

  const changeTab = (next: FriendsTab) => {
    if (next === tab) return;
    setTab(next);
    track('friends_tab_changed', { tab: next });
  };

  const openProfile = (userId: string) => {
    track('profile_opened', { target_user_id: userId, source: 'friends' });
    router.push({ pathname: '/user/[id]', params: { id: userId } });
  };

  // A guest has no friends list: adding someone asks them to sign in first (J · «Дії, для яких
  // потрібен вхід»).
  const sendRequest = (userId: string) =>
    requireAccount('friend_request', () =>
      runFriendAction({ kind: 'send', userId }, () =>
        track('friend_request_sent', { target_user_id: userId, source: 'friends_search' }),
      ),
    );

  const answer = (userId: string, accept: boolean) =>
    runFriendAction({ kind: 'answer', userId, accept }, () =>
      track('friend_request_answered', {
        target_user_id: userId,
        accepted: accept,
        source: 'friends',
      }),
    );

  const confirmRemove = () => {
    const row = removing;
    setRemoving(null);
    if (!row) return;
    runFriendAction({ kind: 'remove', userId: row.id }, () =>
      track('friend_removed', { target_user_id: row.id }),
    );
  };

  const dismissRemove = () => {
    setRemoving(null);
    setSwipeReset(value => value + 1);
  };

  // Read at the moment of sharing: a guest who just signed in has the id only now.
  const invite = () =>
    requireAccount('friend_request', () =>
      runOnline('friends', () => {
        createInvite.mutate(undefined, {
          onSuccess: token => {
            const ownerId = useAuthStore.getState().user?.id;
            if (!ownerId) return;
            track('friend_invite_shared');
            void shareLink({
              message: t('friends.inviteMessage'),
              url: profileLink(ownerId, token),
            });
          },
          onError: failed,
        });
      }),
    );

  const nameOf = (person: Person) => person.name || t('people.noName');

  const searchTrailing = (person: Person) => {
    if (person.relation === 'none') {
      return (
        <Button
          label={t('friends.add')}
          size="md"
          variant="secondary"
          onPress={() => sendRequest(person.id)}
          isDisabled={friendAction.isPending}
          testID={`friends-add-${person.id}`}
        />
      );
    }
    if (person.relation === 'sent') {
      return (
        <Button
          label={t('friends.added')}
          size="md"
          variant="ghost"
          icon="check"
          onPress={() => openProfile(person.id)}
          testID={`friends-added-${person.id}`}
        />
      );
    }
    return undefined;
  };

  const subtitleOf = (person: Person): string | undefined => {
    if (person.relation === 'friends') return t('userProfile.friends');
    if (person.relation === 'received') return t('friends.requestSubtitle');
    return undefined;
  };

  const loading = (
    <View style={styles.loading} testID="friends-loading">
      {Array.from({ length: LOADING_ROWS }, (_, index) => (
        <Skeleton key={index} height={theme.metrics.listItem} />
      ))}
    </View>
  );

  const renderSearch = () => {
    if (search.isPending) return loading;
    if (search.isError) {
      return (
        <View style={styles.state}>
          <ErrorState
            icon="search"
            title={t('people.failed')}
            onRetry={() => void search.refetch()}
            isRetrying={search.isFetching}
            testID="friends-search-error"
          />
        </View>
      );
    }
    if (search.data.length === 0) {
      return (
        <View style={styles.state}>
          <StyledText variant="body" secondary isCentered testID="friends-no-results">
            {t('friends.noResults')}
          </StyledText>
        </View>
      );
    }
    return search.data.map((person, index) => (
      <PersonRow
        key={person.id}
        name={nameOf(person)}
        avatarPath={person.avatarPath}
        subtitle={subtitleOf(person)}
        trailing={searchTrailing(person)}
        onPress={() => openProfile(person.id)}
        hasDivider={index > 0}
        testID={`friends-result-${person.id}`}
      />
    ));
  };

  const renderFriends = () => {
    if (friendRows.length === 0) {
      return (
        <View style={styles.state}>
          <StyledText variant="body" secondary isCentered testID="friends-empty">
            {t('friends.emptyFriends')}
          </StyledText>
        </View>
      );
    }
    return friendRows.map((row, index) => (
      <SwipeToDelete
        key={`${row.id}-${swipeReset}`}
        onDelete={() => setRemoving(row)}
        deleteLabel={t('friends.remove')}
        testID={`friends-swipe-${row.id}`}
      >
        <PersonRow
          name={nameOf(row)}
          avatarPath={row.avatarPath}
          onPress={() => openProfile(row.id)}
          hasDivider={index > 0}
          testID={`friends-row-${row.id}`}
        />
      </SwipeToDelete>
    ));
  };

  const renderRequests = () => {
    if (received.length === 0 && sent.length === 0) {
      return (
        <View style={styles.state}>
          <StyledText variant="body" secondary isCentered testID="friends-requests-empty">
            {t('friends.emptyRequests')}
          </StyledText>
        </View>
      );
    }
    return [
      ...received.map((row, index) => (
        <PersonRow
          key={row.id}
          name={nameOf(row)}
          avatarPath={row.avatarPath}
          subtitle={t('friends.requestSubtitle')}
          onPress={() => openProfile(row.id)}
          hasDivider={index > 0}
          trailing={
            <View style={styles.answer}>
              <IconButton
                icon="check"
                accessibilityLabel={t('userProfile.accept')}
                onPress={() => answer(row.id, true)}
                testID={`friends-accept-${row.id}`}
              />
              <IconButton
                icon="close"
                accessibilityLabel={t('userProfile.decline')}
                onPress={() => answer(row.id, false)}
                testID={`friends-decline-${row.id}`}
              />
            </View>
          }
          testID={`friends-request-${row.id}`}
        />
      )),
      ...sent.map((row, index) => (
        <PersonRow
          key={row.id}
          name={nameOf(row)}
          avatarPath={row.avatarPath}
          subtitle={t('friends.sentSubtitle')}
          onPress={() => openProfile(row.id)}
          hasDivider={received.length + index > 0}
          testID={`friends-sent-${row.id}`}
        />
      )),
    ];
  };

  const renderLists = () => {
    // `isLoading`, not `isPending`: a guest's list never loads, and shows as empty.
    if (friends.isLoading) return loading;
    if (friends.isError) {
      return (
        <View style={styles.state}>
          <ErrorState
            icon="people"
            title={t('friends.loadFailed')}
            onRetry={() => void friends.refetch()}
            isRetrying={friends.isFetching}
            testID="friends-error"
          />
        </View>
      );
    }
    return tab === 'friends' ? renderFriends() : renderRequests();
  };

  return (
    <Screen hasTopInset hasBottomInset testID="screen-I3">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={() => router.back()}
          testID="friends-back"
        />
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
            {t('friends.title')}
          </StyledText>
        </View>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.top}>
        <TextInputField
          placeholder={t('friends.searchPlaceholder')}
          icon="search"
          value={query}
          onChangeText={changeQuery}
          onSubmitEditing={submitSearch}
          returnKeyType="search"
          autoCorrect={false}
          autoFocus={startSearch === '1'}
          error={
            query.trim().length > 0 && query.trim().length < PEOPLE_QUERY_MIN
              ? t('friends.searchHint')
              : undefined
          }
          testID="friends-search"
        />
        {!isSearching && (
          <SegmentedControl
            options={[
              { value: 'friends', label: t('friends.tabs.friends') },
              { value: 'requests', label: t('friends.tabs.requests'), badge: received.length },
            ]}
            selectedValue={tab}
            onChange={changeTab}
            testID="friends-tabs"
          />
        )}
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {isSearching ? renderSearch() : renderLists()}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={t('friends.invite')}
          variant="secondary"
          icon="link"
          onPress={invite}
          isLoading={createInvite.isPending}
          testID="friends-invite"
        />
      </View>
      <ConfirmSheet
        code="sheet_friend_remove"
        isOpen={removing !== null}
        title={t('people.remove.title')}
        confirmLabel={t('people.remove.confirm')}
        cancelLabel={t('people.remove.cancel')}
        onConfirm={confirmRemove}
        onDismiss={dismissRemove}
        testID="friends-remove-confirm"
      />
    </Screen>
  );
};
