import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, useWindowDimensions, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { toggleLike } from '~/domain/community/comments';
import { isServerId } from '~/domain/moderation/reports';
import {
  type CommentAuthor,
  CommunityError,
  type CookedPhoto,
  isOwnAuthor,
} from '~/shared/api/comments';
import {
  useCookedPhotoLike,
  useDeleteCookedPhoto,
  usePostCookedPhoto,
} from '~/shared/api/mutations/comments';
import { useRecipePhotos } from '~/shared/api/queries/comments';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import { pickPhoto, type PhotoSource } from '~/shared/services/photo';
import { useAuthStore } from '~/shared/store/auth';
import { useReportStore } from '~/shared/store/report';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { CommunityPhoto } from '~/widgets/CommunityPhoto';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import type { MenuItem } from '~/widgets/MenuSheet/types';
import { PhotoPickSheet } from '~/widgets/PhotoPickSheet';
import { PhotoViewer } from '~/widgets/PhotoViewer';

import { PhotoFooter } from './sections/PhotoFooter';
import { CaptionSheet } from './sheets/CaptionSheet';
import styles from './styles';

const SCREEN = 'D4';
const LOAD_FAILED = 'load_failed';
const COLUMNS = 3;

type MenuKey = 'delete' | 'report';

interface LikeState {
  isLiked: boolean;
  likesCount: number;
}

// D4 · Фото «Приготували» (docs/06-interactions/D-recipe.md): a grid of the dish as people cooked
// it; a tap opens the photo full screen with its author and caption, a swipe turns to the next.
// Opened from D1 (a photo of the strip or «Усі фото»), from B1 and from I4 on a photo.
export const CookedPhotosScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; photoId?: string }>();
  const recipeId = params.id ?? '';
  const isOnServer = isServerId(recipeId);
  const requireAccount = useAuthGate();
  const runOnline = useOnlineAction();
  const showToast = useToastStore(state => state.show);
  const userId = useAuthStore(state => state.user?.id);
  const photos = useRecipePhotos(recipeId, isOnServer);
  const postPhoto = usePostCookedPhoto();
  const likePhoto = useCookedPhotoLike();
  const deletePhoto = useDeleteCookedPhoto();

  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const [likes, setLikes] = useState<Record<string, LikeState>>({});
  const [menuFor, setMenuFor] = useState<CookedPhoto | null>(null);
  const [toDelete, setToDelete] = useState<CookedPhoto | null>(null);
  const [isPickOpen, setIsPickOpen] = useState(false);
  const [newPhotoUri, setNewPhotoUri] = useState<string | null>(null);
  const [captionKey, setCaptionKey] = useState(0);
  const [handledPhotoId, setHandledPhotoId] = useState<string | null>(null);

  const items = photos.data ?? [];
  const gap = theme.space.s4;
  const tile = Math.floor((width - theme.space.s20 * 2 - gap * (COLUMNS - 1)) / COLUMNS);

  const view = (index: number) => {
    if (items[index]) setViewIndex(index);
  };

  // From D1, B1, I1 / I2 or I4 on one photo: it opens full screen over the grid.
  if (params.photoId && handledPhotoId !== params.photoId && photos.data) {
    setHandledPhotoId(params.photoId);
    const index = photos.data.findIndex(photo => photo.id === params.photoId);
    if (index >= 0) setViewIndex(index);
  }

  // Every photo that comes on screen, by a tap in the grid or a swipe.
  const viewedId = viewIndex === null ? undefined : items[viewIndex]?.id;
  useEffect(() => {
    if (viewedId === undefined || viewIndex === null) return;
    track('cooked_photo_viewed', { photo_id: viewedId, position: viewIndex + 1 });
  }, [viewedId, viewIndex]);

  const nameOf = (author: CommentAuthor) => author.name || t('people.noName');

  const failed = (error: unknown) => {
    const code = error instanceof CommunityError ? error.code : 'failed';
    if (code === 'offline') {
      track('offline_action_blocked', { action: 'photo' });
      showToast(t('offline.actionBlocked'));
      return;
    }
    track('action_failed', { action: 'photo', error_code: code });
    showToast(t('comments.failed'));
  };

  const likeStateOf = (photo: CookedPhoto): LikeState =>
    likes[photo.id] ?? { isLiked: photo.isLiked, likesCount: photo.likesCount };

  const like = (photo: CookedPhoto) =>
    requireAccount('like', () =>
      runOnline('photo', () => {
        const current = likeStateOf(photo);
        const next = toggleLike(current);
        setLikes(state => ({ ...state, [photo.id]: next }));
        track('cooked_photo_liked', { photo_id: photo.id, liked: next.isLiked });
        likePhoto
          .mutateAsync({ id: photo.id, liked: next.isLiked })
          .then(count =>
            setLikes(state => ({
              ...state,
              [photo.id]: { isLiked: next.isLiked, likesCount: count },
            })),
          )
          .catch((error: unknown) => {
            setLikes(state => ({ ...state, [photo.id]: current }));
            failed(error);
          });
      }),
    );

  const openProfile = (author: CommentAuthor) => {
    track('profile_opened', { target_user_id: author.id, source: 'photos' });
    setViewIndex(null);
    if (isOwnAuthor(author.id, userId)) {
      router.push('/profile');
      return;
    }
    router.push({ pathname: '/user/[id]', params: { id: author.id } });
  };

  const menuItems = (photo: CookedPhoto): MenuItem<MenuKey>[] => [
    isOwnAuthor(photo.author.id, userId)
      ? { key: 'delete', label: t('cookedPhotos.menu.delete'), icon: 'trash', isDanger: true }
      : { key: 'report', label: t('cookedPhotos.menu.report'), icon: 'flag' },
  ];

  const selectMenu = (key: MenuKey) => {
    const photo = menuFor;
    setMenuFor(null);
    if (!photo) return;
    if (key === 'report') {
      track('report_opened', { target_kind: 'photo', target_id: photo.id });
      useReportStore
        .getState()
        .open({ kind: 'photo', id: photo.id, userId: photo.author.id }, () => {
          setViewIndex(null);
          void photos.refetch();
        });
    }
    if (key === 'delete') setToDelete(photo);
  };

  const confirmDelete = () => {
    const photo = toDelete;
    setToDelete(null);
    if (!photo) return;
    runOnline('photo', () => {
      deletePhoto
        .mutateAsync({ id: photo.id, photoPath: photo.photoPath })
        .then(() => {
          track('cooked_photo_deleted', { photo_id: photo.id });
          setViewIndex(null);
        })
        .catch((error: unknown) => failed(error));
    });
  };

  const add = () => {
    track('cooked_photo_add_tapped', { recipe_id: recipeId, source: 'photos' });
    requireAccount('photo_post', () => setIsPickOpen(true));
  };

  const pick = async (source: PhotoSource) => {
    setIsPickOpen(false);
    try {
      const photo = await pickPhoto(source);
      if (!photo) return;
      setCaptionKey(key => key + 1);
      setNewPhotoUri(photo.uri);
    } catch (error) {
      reportError(error, 'cookedPhotos.pickPhoto');
    }
  };

  // «Фото завантажується з індикатором, з'являється першим у сітці».
  const publish = (caption: string) => {
    const uri = newPhotoUri;
    if (!uri) return;
    runOnline('photo', () => {
      postPhoto
        .mutateAsync({ recipeId, photoUri: uri, caption })
        .then(() => {
          track('cooked_photo_posted', {
            recipe_id: recipeId,
            source: 'photos',
            has_caption: caption.length > 0,
          });
          setNewPhotoUri(null);
        })
        .catch((error: unknown) => failed(error));
    });
  };

  const renderGrid = () => {
    if (isOnServer && photos.isLoading) {
      return (
        <View style={styles.grid} testID="photos-loading">
          {Array.from({ length: COLUMNS * 2 }, (_, index) => (
            <Skeleton key={index} width={tile} height={tile} />
          ))}
        </View>
      );
    }
    if (isOnServer && !photos.data && (photos.isError || photos.fetchStatus === 'paused')) {
      return (
        <View style={styles.state}>
          <ErrorState
            icon="photo"
            title={photos.isError ? t('cookedPhotos.loadFailed') : t('offline.actionBlocked')}
            onRetry={() => {
              track('retry_tapped', { screen: SCREEN, error_code: LOAD_FAILED });
              void photos.refetch();
            }}
            isRetrying={photos.isFetching}
            testID="photos-error"
          />
        </View>
      );
    }
    if (items.length === 0) {
      return (
        <View style={styles.state}>
          <StyledText variant="body" secondary isCentered testID="photos-empty">
            {t('cookedPhotos.empty')}
          </StyledText>
        </View>
      );
    }
    return (
      <FlatList
        data={items}
        keyExtractor={photo => photo.id}
        numColumns={COLUMNS}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.content}
        renderItem={({ item, index }) => (
          <CommunityPhoto
            path={item.photoPath}
            size={tile}
            onPress={() => view(index)}
            accessibilityLabel={t('cookedPhotos.a11y.photoBy', { name: nameOf(item.author) })}
            testID={`photo-${item.id}`}
          />
        )}
        testID="photos-grid"
      />
    );
  };

  const current = viewIndex === null ? undefined : items[viewIndex];
  const currentLikes = current ? likeStateOf(current) : undefined;

  return (
    <Screen hasTopInset hasBottomInset testID="screen-D4">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={() => router.back()}
          testID="photos-back"
        />
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
            {t('cookedPhotos.title')}
          </StyledText>
        </View>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.body}>{renderGrid()}</View>
      {isOnServer && (
        <View style={styles.footer}>
          <Button label={t('cookedPhotos.add')} icon="camera" onPress={add} testID="photos-add" />
        </View>
      )}
      <PhotoPickSheet
        isOpen={isPickOpen}
        hasPhoto={false}
        onPick={source => void pick(source)}
        onRemove={() => setIsPickOpen(false)}
        onDismiss={() => setIsPickOpen(false)}
      />
      <CaptionSheet
        key={captionKey}
        isOpen={newPhotoUri !== null}
        photoUri={newPhotoUri}
        isPublishing={postPhoto.isPending}
        onPublish={publish}
        onDismiss={() => setNewPhotoUri(null)}
      />
      {current && currentLikes && viewIndex !== null && (
        <PhotoViewer
          photos={items.map(photo => ({
            id: photo.id,
            path: photo.photoPath,
            label: t('cookedPhotos.a11y.photoBy', { name: nameOf(photo.author) }),
          }))}
          index={viewIndex}
          onIndexChange={view}
          onClose={() => setViewIndex(null)}
          closeLabel={t('common.a11y.close')}
          footer={
            <PhotoFooter
              authorName={nameOf(current.author)}
              avatarPath={current.author.avatarPath}
              caption={current.caption}
              likesCount={currentLikes.likesCount}
              isLiked={currentLikes.isLiked}
              labels={{ like: t('comments.a11y.like'), more: t('comments.a11y.more') }}
              onAuthor={() => openProfile(current.author)}
              onLike={() => like(current)}
              onMore={() => setMenuFor(current)}
            />
          }
          testID="photos-viewer"
        />
      )}
      <MenuSheet
        code="sheet_cooked_photo_menu"
        isOpen={menuFor !== null}
        items={menuFor ? menuItems(menuFor) : []}
        onSelect={selectMenu}
        onDismiss={() => setMenuFor(null)}
        testID="photos-menu"
      />
      <ConfirmSheet
        code="sheet_cooked_photo_delete"
        isOpen={toDelete !== null}
        title={t('cookedPhotos.delete.title')}
        confirmLabel={t('cookedPhotos.delete.confirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onDismiss={() => setToDelete(null)}
        testID="photos-delete"
      />
    </Screen>
  );
};
