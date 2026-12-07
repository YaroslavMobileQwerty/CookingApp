import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, type TextInput, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import {
  canSendComment,
  COMMENT_MAX,
  type CommentKind,
  toggleLike,
} from '~/domain/community/comments';
import { isServerId } from '~/domain/moderation/reports';
import {
  type CommentAuthor,
  type CommentRecord,
  CommunityError,
  type CommentThread as Thread,
  isOwnAuthor,
} from '~/shared/api/comments';
import {
  useCommentLike,
  useDeleteComment,
  useMarkAnswer,
  usePostComment,
} from '~/shared/api/mutations/comments';
import { useComments } from '~/shared/api/queries/comments';
import { useProfile } from '~/shared/api/queries/people';
import { useRecipe } from '~/shared/api/queries/recipes';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import { mediaSource, pickPhoto, type PhotoSource } from '~/shared/services/photo';
import { useAuthStore } from '~/shared/store/auth';
import { useReportStore } from '~/shared/store/report';
import { useToastStore } from '~/shared/store/toast';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { CommentItem } from '~/widgets/CommentItem';
import type { CommentItemLabels } from '~/widgets/CommentItem/types';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import type { MenuItem } from '~/widgets/MenuSheet/types';
import { PhotoPickSheet } from '~/widgets/PhotoPickSheet';
import { PhotoViewer } from '~/widgets/PhotoViewer';

import { CommentComposer } from './sections/CommentComposer';
import { CommentThread } from './sections/CommentThread';
import styles from './styles';
import type { PendingComment, ThreadRecord } from './sections/CommentThread/types';

const SCREEN = 'D3';
const LOAD_FAILED = 'load_failed';
const LOADING_ROWS = 3;

type MenuKey = 'answer' | 'delete' | 'report';

interface ReplyTarget {
  threadId: string;
  name: string;
  kind: CommentKind;
}

interface LikeState {
  isLiked: boolean;
  likesCount: number;
}

const isMember = (): boolean => {
  const user = useAuthStore.getState().user;
  return Boolean(user && !user.isAnonymous);
};

// D3 · Коментарі й питання (docs/06-interactions/D-recipe.md): two tabs, threads with replies,
// the field at the bottom. Reading needs no account; writing, hearts and photos ask a guest to
// sign in first. Opened from D1 («Запитати» opens the field on «питання») and from I4 on a record.
export const CommentsScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; commentId?: string; ask?: string }>();
  const recipeId = params.id ?? '';
  const isOnServer = isServerId(recipeId);
  const requireAccount = useAuthGate();
  const runOnline = useOnlineAction();
  const showToast = useToastStore(state => state.show);
  const userId = useAuthStore(state => state.user?.id);
  const recipe = useRecipe(isOnServer ? recipeId : undefined);
  const me = useProfile('me');
  const postComment = usePostComment();
  const likeComment = useCommentLike();
  const deleteComment = useDeleteComment();
  const markAnswer = useMarkAnswer();

  const initialKind: CommentKind = params.ask ? 'question' : 'comment';
  const [tab, setTab] = useState<CommentKind>(initialKind);
  const [kind, setKind] = useState<CommentKind>(initialKind);
  const [text, setText] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [pending, setPending] = useState<PendingComment[]>([]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [likes, setLikes] = useState<Record<string, LikeState>>({});
  const [menuFor, setMenuFor] = useState<ThreadRecord | null>(null);
  const [toDelete, setToDelete] = useState<ThreadRecord | null>(null);
  const [isPhotoSheetOpen, setIsPhotoSheetOpen] = useState(false);
  const [viewing, setViewing] = useState<ThreadRecord | null>(null);
  const [scrollIndex, setScrollIndex] = useState<number | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const listRef = useRef<FlatList<Thread>>(null);
  const hasScrolled = useRef(false);
  const [isTargetHandled, setIsTargetHandled] = useState(false);

  const comments = useComments(recipeId, 'comment', isOnServer);
  const questions = useComments(recipeId, 'question', isOnServer);
  const list = tab === 'comment' ? comments : questions;
  const threads = useMemo(() => list.data?.pages.flat() ?? [], [list.data]);
  const recipeAuthorId = recipe.data?.authorId;
  const isRecipeAuthor = recipeAuthorId !== undefined && isOwnAuthor(recipeAuthorId, userId);

  // «Запитати» on D1: the field opens at once for someone who may write.
  useEffect(() => {
    if (params.ask && isMember()) inputRef.current?.focus();
  }, [params.ask]);

  // From I4: the record is looked for in the first page of both tabs, once both have arrived. A
  // reply or an older record leaves the list at its top.
  if (params.commentId && !isTargetHandled && comments.data && questions.data) {
    const target = params.commentId;
    setIsTargetHandled(true);
    const inComments = comments.data.pages.flat().findIndex(item => item.id === target);
    const inQuestions = questions.data.pages.flat().findIndex(item => item.id === target);
    if (inComments >= 0 || inQuestions >= 0) {
      const found: CommentKind = inComments >= 0 ? 'comment' : 'question';
      setTab(found);
      setKind(found);
      setScrollIndex(inComments >= 0 ? inComments : inQuestions);
    }
  }

  useEffect(() => {
    if (scrollIndex === null || hasScrolled.current || threads.length <= scrollIndex) return;
    hasScrolled.current = true;
    listRef.current?.scrollToIndex({ index: scrollIndex, animated: false, viewPosition: 0 });
  }, [scrollIndex, threads.length]);

  const nameOf = useCallback((author: CommentAuthor) => author.name || t('people.noName'), [t]);

  const failed = (error: unknown, action: string) => {
    const code = error instanceof CommunityError ? error.code : 'failed';
    if (code === 'offline') {
      track('offline_action_blocked', { action });
      showToast(t('offline.actionBlocked'));
      return;
    }
    track('action_failed', { action, error_code: code });
    showToast(t('comments.failed'));
  };

  const changeTab = (next: CommentKind) => {
    if (next === tab) return;
    setTab(next);
    if (!replyTo) setKind(next);
    track('comments_tab_changed', { tab: next });
  };

  const focusComposer = () => {
    track('comment_composer_focused', { kind: replyTo?.kind ?? kind });
    if (isMember()) return;
    inputRef.current?.blur();
    requireAccount('comment_post', () => inputRef.current?.focus());
  };

  const attach = () => requireAccount('comment_post', () => setIsPhotoSheetOpen(true));

  const pick = async (source: PhotoSource) => {
    setIsPhotoSheetOpen(false);
    try {
      const photo = await pickPhoto(source);
      if (!photo) return;
      setPhotoUri(photo.uri);
      track('comment_photo_attached', { media_source: mediaSource(source) });
    } catch (error) {
      reportError(error, 'comments.pickPhoto');
    }
  };

  // Each send waits for its own answer, so two quick records each get their own status.
  const deliver = (item: PendingComment) => {
    postComment
      .mutateAsync({
        recipeId,
        kind: item.kind,
        body: item.body,
        photoUri: item.photoUri,
        replyTo: item.replyTo,
      })
      .then(() => {
        track('comment_posted', {
          recipe_id: recipeId,
          kind: item.kind,
          has_photo: item.photoUri !== null,
          length: item.body.length,
          is_reply: item.replyTo !== null,
        });
        setPending(current => current.filter(entry => entry.localId !== item.localId));
        const threadId = item.replyTo;
        if (threadId) setExpanded(current => new Set(current).add(threadId));
      })
      .catch((error: unknown) => {
        setPending(current =>
          current.map(entry =>
            entry.localId === item.localId ? { ...entry, status: 'failed' } : entry,
          ),
        );
        const code = error instanceof CommunityError ? error.code : 'failed';
        track('action_failed', { action: 'comment', error_code: code });
      });
  };

  const send = () => {
    const body = text.trim();
    if (!canSendComment(body, photoUri !== null)) return;
    requireAccount('comment_post', () =>
      runOnline('comment', () => {
        const item: PendingComment = {
          localId: `local-${Date.now()}`,
          kind: replyTo?.kind ?? kind,
          body,
          photoUri,
          replyTo: replyTo?.threadId ?? null,
          status: 'sending',
        };
        setPending(current => [item, ...current]);
        setText('');
        setPhotoUri(null);
        setReplyTo(null);
        // The new record shows in the tab it went to.
        if (!item.replyTo) setTab(item.kind);
        deliver(item);
      }),
    );
  };

  const retry = (item: PendingComment) =>
    runOnline('comment', () => {
      setPending(current =>
        current.map(entry =>
          entry.localId === item.localId ? { ...entry, status: 'sending' } : entry,
        ),
      );
      deliver({ ...item, status: 'sending' });
    });

  const startReply = (item: ThreadRecord) => {
    track('comment_reply_started', { comment_id: item.record.id });
    setReplyTo({ threadId: item.threadId, name: nameOf(item.record.author), kind: item.kind });
    inputRef.current?.focus();
  };

  const likeStateOf = (record: CommentRecord): LikeState =>
    likes[record.id] ?? { isLiked: record.isLiked, likesCount: record.likesCount };

  // The heart turns at once; an error turns it back.
  const like = (record: CommentRecord) =>
    requireAccount('like', () =>
      runOnline('comment', () => {
        const current = likeStateOf(record);
        const next = toggleLike(current);
        setLikes(state => ({ ...state, [record.id]: next }));
        track('comment_liked', { comment_id: record.id, liked: next.isLiked });
        likeComment
          .mutateAsync({ id: record.id, liked: next.isLiked })
          .then(count =>
            setLikes(state => ({
              ...state,
              [record.id]: { isLiked: next.isLiked, likesCount: count },
            })),
          )
          .catch((error: unknown) => {
            setLikes(state => ({ ...state, [record.id]: current }));
            failed(error, 'comment');
          });
      }),
    );

  const openProfile = (author: CommentAuthor) => {
    track('profile_opened', { target_user_id: author.id, source: 'comments' });
    if (isOwnAuthor(author.id, userId)) {
      router.push('/profile');
      return;
    }
    router.push({ pathname: '/user/[id]', params: { id: author.id } });
  };

  const openPhoto = (item: ThreadRecord) => {
    track('comment_photo_opened', { comment_id: item.record.id });
    setViewing(item);
  };

  const expand = (threadId: string) => {
    track('comment_replies_expanded', { comment_id: threadId });
    setExpanded(current => new Set(current).add(threadId));
  };

  const menuItems = (item: ThreadRecord): MenuItem<MenuKey>[] => {
    const items: MenuItem<MenuKey>[] = [];
    if (isRecipeAuthor && item.isReply && item.kind === 'question') {
      items.push({
        key: 'answer',
        label: item.isAnswer ? t('comments.menu.unmarkAnswer') : t('comments.menu.markAnswer'),
        icon: 'check',
      });
    }
    items.push(
      isOwnAuthor(item.record.author.id, userId)
        ? { key: 'delete', label: t('comments.menu.delete'), icon: 'trash', isDanger: true }
        : { key: 'report', label: t('comments.menu.report'), icon: 'flag' },
    );
    return items;
  };

  const selectMenu = (key: MenuKey) => {
    const item = menuFor;
    setMenuFor(null);
    if (!item) return;
    if (key === 'report') {
      track('report_opened', { target_kind: 'comment', target_id: item.record.id });
      // Once the author is blocked, their records leave the lists.
      useReportStore
        .getState()
        .open({ kind: 'comment', id: item.record.id, userId: item.record.author.id }, () => {
          void comments.refetch();
          void questions.refetch();
        });
    }
    if (key === 'delete') setToDelete(item);
    if (key === 'answer') {
      const marked = !item.isAnswer;
      runOnline('comment', () => {
        markAnswer
          .mutateAsync({ id: item.record.id, threadId: item.threadId, marked })
          .then(() => track('question_answer_marked', { comment_id: item.record.id, marked }))
          .catch((error: unknown) => failed(error, 'comment'));
      });
    }
  };

  // «Запис зникає разом із відповідями».
  const confirmDelete = () => {
    const item = toDelete;
    setToDelete(null);
    if (!item) return;
    runOnline('comment', () => {
      deleteComment
        .mutateAsync({ id: item.record.id, photoPath: item.record.photoPath })
        .then(() => track('comment_deleted', { comment_id: item.record.id, kind: item.kind }))
        .catch((error: unknown) => failed(error, 'comment'));
    });
  };

  const labels: CommentItemLabels = {
    like: t('comments.a11y.like'),
    more: t('comments.a11y.more'),
    photo: t('comments.a11y.photo'),
    sending: t('comments.sending'),
    failed: t('comments.notSent'),
    retry: t('comments.retry'),
    answer: t('comments.answer'),
    reply: t('comments.reply'),
  };

  const renderRecord = (item: ThreadRecord) => {
    const { record } = item;
    const likeState = likeStateOf(record);
    return (
      <CommentItem
        authorName={nameOf(record.author)}
        avatarPath={record.author.avatarPath}
        body={record.body}
        photo={record.photoPath ? { path: record.photoPath } : null}
        likesCount={likeState.likesCount}
        isLiked={likeState.isLiked}
        isAnswer={item.isAnswer}
        isReply={item.isReply}
        labels={labels}
        onAuthor={() => openProfile(record.author)}
        onPhoto={() => openPhoto(item)}
        onLike={() => like(record)}
        onMore={() => setMenuFor(item)}
        onRetry={() => undefined}
        onReply={item.isReply ? undefined : () => startReply(item)}
        testID={`comment-${record.id}`}
      />
    );
  };

  const renderPending = (item: PendingComment) => (
    <CommentItem
      authorName={me.data?.name || t('people.noName')}
      avatarPath={me.data?.avatarPath ?? null}
      body={item.body}
      photo={item.photoUri ? { uri: item.photoUri } : null}
      likesCount={0}
      isLiked={false}
      isReply={item.replyTo !== null}
      status={item.status}
      labels={labels}
      onAuthor={() => router.push('/profile')}
      onPhoto={() => undefined}
      onLike={() => undefined}
      onMore={() => undefined}
      onRetry={() => retry(item)}
      testID={`pending-${item.localId}`}
    />
  );

  const topPending = pending.filter(item => item.replyTo === null && item.kind === tab);

  const renderEmpty = () => {
    if (isOnServer && list.isLoading) {
      return (
        <View style={styles.loading} testID="comments-loading">
          {Array.from({ length: LOADING_ROWS }, (_, index) => (
            <Skeleton key={index} height={theme.metrics.listItem} />
          ))}
        </View>
      );
    }
    if (isOnServer && !list.data && (list.isError || list.fetchStatus === 'paused')) {
      return (
        <View style={styles.state}>
          <ErrorState
            icon="chat"
            title={list.isError ? t('comments.loadFailed') : t('offline.actionBlocked')}
            onRetry={() => {
              track('retry_tapped', { screen: SCREEN, error_code: LOAD_FAILED });
              void list.refetch();
            }}
            isRetrying={list.isFetching}
            testID="comments-error"
          />
        </View>
      );
    }
    if (topPending.length > 0) return undefined;
    return (
      <View style={styles.state}>
        <StyledText variant="body" secondary isCentered testID="comments-empty">
          {t(`comments.empty.${tab}`)}
        </StyledText>
      </View>
    );
  };

  const viewer = viewing?.record.photoPath
    ? [
        {
          id: viewing.record.id,
          path: viewing.record.photoPath,
          label: t('comments.a11y.photoBy', { name: nameOf(viewing.record.author) }),
        },
      ]
    : null;

  return (
    <Screen hasTopInset hasBottomInset testID="screen-D3">
      <KeyboardAvoidingView behavior="padding" style={styles.body}>
        <View style={styles.header}>
          <IconButton
            icon="back"
            accessibilityLabel={t('common.a11y.back')}
            onPress={() => router.back()}
            testID="comments-back"
          />
          <View style={styles.title}>
            <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
              {t('comments.title')}
            </StyledText>
          </View>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.tabs}>
          <SegmentedControl
            options={[
              { value: 'comment', label: t('comments.tabs.comment') },
              { value: 'question', label: t('comments.tabs.question') },
            ]}
            selectedValue={tab}
            onChange={changeTab}
            testID="comments-tabs"
          />
        </View>
        <FlatList
          ref={listRef}
          style={styles.list}
          contentContainerStyle={styles.content}
          data={isOnServer ? threads : []}
          keyExtractor={item => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            <View>
              {topPending.map(item => (
                <View key={item.localId}>{renderPending(item)}</View>
              ))}
            </View>
          }
          ListEmptyComponent={renderEmpty()}
          ListFooterComponent={
            list.isFetchingNextPage ? (
              <View style={styles.loading} testID="comments-more">
                <Skeleton height={theme.metrics.listItem} />
              </View>
            ) : undefined
          }
          onEndReached={() => {
            if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
          }}
          onScrollToIndexFailed={info =>
            listRef.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: false,
            })
          }
          renderItem={({ item }) => (
            <CommentThread
              thread={item}
              pending={pending.filter(entry => entry.replyTo === item.id)}
              isExpanded={expanded.has(item.id)}
              onExpand={() => expand(item.id)}
              expandLabel={t('comments.showReplies', { n: item.repliesCount })}
              renderRecord={renderRecord}
              renderPending={renderPending}
            />
          )}
          testID="comments-list"
        />
        <CommentComposer
          value={text}
          onChangeText={setText}
          kind={kind}
          onKindChange={setKind}
          photoUri={photoUri}
          onAttach={attach}
          onRemovePhoto={() => setPhotoUri(null)}
          replyLabel={replyTo ? t('comments.replyTo', { name: replyTo.name }) : null}
          onCancelReply={() => setReplyTo(null)}
          onFocus={focusComposer}
          onSend={send}
          canSend={isOnServer && canSendComment(text, photoUri !== null)}
          maxLength={COMMENT_MAX}
          inputRef={inputRef}
          labels={{
            placeholder: t(`comments.placeholder.${replyTo?.kind ?? kind}`),
            kinds: { comment: t('comments.kinds.comment'), question: t('comments.kinds.question') },
            attach: t('comments.a11y.attach'),
            removePhoto: t('comments.a11y.removePhoto'),
            photo: t('comments.a11y.photo'),
            send: t('comments.a11y.send'),
            cancelReply: t('comments.a11y.cancelReply'),
          }}
        />
      </KeyboardAvoidingView>
      <PhotoPickSheet
        isOpen={isPhotoSheetOpen}
        hasPhoto={photoUri !== null}
        onPick={source => void pick(source)}
        onRemove={() => {
          setIsPhotoSheetOpen(false);
          setPhotoUri(null);
        }}
        onDismiss={() => setIsPhotoSheetOpen(false)}
      />
      <MenuSheet
        code="sheet_comment_menu"
        isOpen={menuFor !== null}
        items={menuFor ? menuItems(menuFor) : []}
        onSelect={selectMenu}
        onDismiss={() => setMenuFor(null)}
        testID="comments-menu"
      />
      <ConfirmSheet
        code="sheet_comment_delete"
        isOpen={toDelete !== null}
        title={t('comments.delete.title')}
        message={t('comments.delete.message')}
        confirmLabel={t('comments.delete.confirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onDismiss={() => setToDelete(null)}
        testID="comments-delete"
      />
      {viewer && (
        <PhotoViewer
          photos={viewer}
          index={0}
          onIndexChange={() => undefined}
          onClose={() => setViewing(null)}
          closeLabel={t('common.a11y.close')}
          testID="comments-viewer"
        />
      )}
    </Screen>
  );
};
