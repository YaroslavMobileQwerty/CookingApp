import { useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';

import { RECOGNIZE_MIME_TYPES, type RecognizeMimeType } from '~/domain/ai/recognize';
import { productName } from '~/domain/products/catalog';
import type { RecipeLocale } from '~/domain/recipe/types';
import { normalizeName } from '~/domain/shopping/merge';
import { AiError, type AiFailure, recognizeProducts } from '~/shared/api/ai';
import { findProduct, listProducts } from '~/shared/api/products';
import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import {
  type CameraPermission,
  mediaSource,
  openAppSettings,
  type PhotoSource,
  type PickedPhoto,
  pickPhoto,
  requestCameraAccess,
  takeViewfinderPhoto,
  type ViewfinderRef,
} from '~/shared/services/photo';
import { useDiscoverStore } from '~/shared/store/discover';
import { useNetworkStore } from '~/shared/store/network';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';

import { CaptureState } from './sections/CaptureState';
import { RecognizingState } from './sections/RecognizingState';
import { ReviewList } from './sections/ReviewList';
import type { ReviewProduct } from './sections/ReviewList/types';
import styles from './styles';

const SCREEN = 'C4';
// «Додати пропущене»: how many catalogue matches show under the field.
const MAX_SUGGESTIONS = 8;

// The `reason` of `discover_photo_retried` / `discover_photo_failed`.
type FailReason = 'nothing_found' | 'offline';

interface Photo {
  mimeType: RecognizeMimeType;
  data: string;
}

type PhotoState =
  | { kind: 'asking' }
  | { kind: 'camera' }
  | { kind: 'denied' }
  | { kind: 'recognizing' }
  | { kind: 'review'; recognized: string[] }
  | { kind: 'empty' }
  | { kind: 'offline' }
  // `photo` is kept for «Спробувати ще»; null when the picture itself could not be read.
  | { kind: 'error'; code: AiFailure; photo: Photo | null };

const isMimeType = (value: string): value is RecognizeMimeType =>
  (RECOGNIZE_MIME_TYPES as readonly string[]).includes(value);

const photoFrom = (picked: PickedPhoto): Photo | null => {
  const mimeType = picked.mimeType ?? '';
  if (!picked.base64 || !isMimeType(mimeType)) return null;
  return { mimeType, data: picked.base64 };
};

// C4 · Фото продуктів (docs/06-interactions/C-search.md): the live viewfinder or the gallery,
// recognition on the server (`import` limit), the found products to correct, then back to C3 step
// 1 with them marked. States: no camera access, recognising, nothing found, no network, error.
export const DiscoverPhotoScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language as RecipeLocale;
  const pantry = useDiscoverStore(state => state.pantry);
  const markProducts = useDiscoverStore(state => state.markProducts);
  const setStep = useDiscoverStore(state => state.setStep);
  const showToast = useToastStore(state => state.show);
  const { openPaywall } = usePaywallGate();
  const isFocused = useIsFocused();
  const [state, setState] = useState<PhotoState>({ kind: 'asking' });
  const [items, setItems] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [isShooting, setIsShooting] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const isMounted = useRef(true);
  const viewfinder = useRef<ViewfinderRef | null>(null);

  useEffect(
    () => () => {
      isMounted.current = false;
      pending.current?.abort();
    },
    [],
  );

  const choice = useCallback(
    (id: string): ReviewProduct | null => {
      const product = findProduct(id);
      return product ? { id, name: productName(product, locale) } : null;
    },
    [locale],
  );

  const leaveToWizard = () => {
    setStep(1);
    if (router.canGoBack()) router.back();
    else router.replace('/discover');
  };

  // Sends the photo; every answer becomes a state of the screen.
  const send = async (photo: Photo): Promise<void> => {
    if (!useNetworkStore.getState().isOnline) {
      setState({ kind: 'offline' });
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setState({ kind: 'recognizing' });
    try {
      const reply = await recognizeProducts(
        { image: photo, locale },
        { signal: controller.signal },
      );
      if (!isMounted.current || controller.signal.aborted) return;
      // Pantry products count as present already; ids this device does not know are left out.
      const recognized = reply.productIds.filter(
        id => !pantry.includes(id) && findProduct(id) !== undefined,
      );
      setItems(recognized);
      setQuery('');
      setState(recognized.length > 0 ? { kind: 'review', recognized } : { kind: 'empty' });
    } catch (error) {
      const code: AiFailure = error instanceof AiError ? error.code : 'unavailable';
      if (code === 'cancelled' || !isMounted.current || controller.signal.aborted) return;
      if (code === 'offline') {
        setState({ kind: 'offline' });
        return;
      }
      if (code === 'subscription_required') {
        setState({ kind: 'camera' });
        openPaywall('ai_feature', () => void send(photo));
        return;
      }
      if (code === 'limit_reached') {
        setState({ kind: 'camera' });
        track('ai_limit_reached');
        showToast(t('ai.limitReached'));
        return;
      }
      track('error_shown', { screen: SCREEN, error_code: code });
      setState({ kind: 'error', code, photo });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  };

  // The picture itself could not be read or taken: the error state, «Спробувати ще» takes another.
  const showUnreadable = () => {
    track('error_shown', { screen: SCREEN, error_code: 'bad_request' });
    setState({ kind: 'error', code: 'bad_request', photo: null });
  };

  const recognize = async (picked: PickedPhoto, source: PhotoSource): Promise<void> => {
    track('discover_photo_captured', { media_source: mediaSource(source) });
    const photo = photoFrom(picked);
    if (photo) await send(photo);
    else showUnreadable();
  };

  // The shutter: a picture from the live viewfinder.
  const shoot = async (): Promise<void> => {
    if (isShooting) return;
    setIsShooting(true);
    const picked = await takeViewfinderPhoto(viewfinder.current);
    if (!isMounted.current) return;
    setIsShooting(false);
    if (picked) await recognize(picked, 'camera');
    else showUnreadable();
  };

  const pickFromGallery = async (): Promise<void> => {
    const picked = await pickPhoto('library', { isForRecognition: true });
    if (!picked || !isMounted.current) return;
    await recognize(picked, 'library');
  };

  // «Повернення до камери»: the viewfinder with the shutter.
  const backToCamera = () => setState({ kind: 'camera' });

  // Only the first answer is tracked; a later one comes back from the settings.
  const onCameraAnswer = useEffectEvent((status: CameraPermission, isFirst: boolean) => {
    if (isFirst) track('camera_permission_result', { permission_status: status });
    setState(status === 'granted' ? { kind: 'camera' } : { kind: 'denied' });
  });

  const askCamera = useEffectEvent((isFirst: boolean) => {
    requestCameraAccess()
      .then(status => {
        if (isMounted.current) onCameraAnswer(status, isFirst);
      })
      .catch((error: unknown) => reportError(error, 'discoverPhoto.camera'));
  });

  // The system prompt, once, when the screen opens.
  useEffect(() => {
    askCamera(true);
  }, []);

  // Back from the system settings with the camera allowed: the shutter is there.
  const isDenied = state.kind === 'denied';
  useEffect(() => {
    if (!isDenied) return undefined;
    const subscription = AppState.addEventListener('change', next => {
      if (next === 'active') askCamera(false);
    });
    return () => subscription.remove();
  }, [isDenied]);

  const close = () => {
    pending.current?.abort();
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    if (router.canGoBack()) router.back();
    else router.replace('/discover');
  };

  const cancel = () => {
    pending.current?.abort();
    pending.current = null;
    track('discover_photo_cancelled');
    backToCamera();
  };

  const retake = () => {
    track('discover_photo_retried', { reason: 'nothing_found' });
    backToCamera();
  };

  const chooseByHand = (reason: FailReason) => {
    track('discover_photo_failed', { reason });
    leaveToWizard();
  };

  // A photo the server refused (`bad_request`: too large, unreadable) is taken again instead.
  const retry = (code: AiFailure, photo: Photo | null) => {
    track('retry_tapped', { screen: SCREEN, error_code: code });
    if (photo && code !== 'bad_request') void send(photo);
    else backToCamera();
  };

  const remove = (productId: string) => {
    setItems(current => current.filter(id => id !== productId));
    track('discover_photo_item_removed', { product_id: productId });
  };

  const add = (productId: string) => {
    setItems(current => (current.includes(productId) ? current : [...current, productId]));
    setQuery('');
    track('discover_photo_item_added', { product_id: productId });
  };

  const confirm = (recognized: string[]) => {
    track('discover_photo_confirmed', {
      recognized_count: recognized.length,
      removed_count: recognized.filter(id => !items.includes(id)).length,
      added_count: items.filter(id => !recognized.includes(id)).length,
    });
    markProducts(items);
    if (router.canGoBack()) router.back();
    else router.replace('/discover');
  };

  const listed = useMemo(() => items.flatMap(id => choice(id) ?? []), [items, choice]);

  const suggestions = useMemo(() => {
    const needle = normalizeName(query);
    if (!needle) return [];
    return listProducts()
      .filter(product => !items.includes(product.id) && !pantry.includes(product.id))
      .map(product => ({ id: product.id, name: productName(product, locale) }))
      .filter(product => normalizeName(product.name).includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name, locale))
      .slice(0, MAX_SUGGESTIONS);
  }, [query, items, pantry, locale]);

  const body = () => {
    switch (state.kind) {
      case 'asking':
        return <View style={styles.fill} />;
      case 'camera':
      case 'denied':
        return (
          <CaptureState
            isDenied={state.kind === 'denied'}
            isActive={isFocused}
            isShooting={isShooting}
            viewfinderRef={viewfinder}
            onShutter={() => void shoot()}
            onGallery={() => void pickFromGallery()}
            onOpenSettings={openAppSettings}
          />
        );
      case 'recognizing':
        return <RecognizingState onCancel={cancel} />;
      case 'review':
        return (
          <>
            <View style={styles.fill}>
              <FormScroll testID="discover-photo-form">
                <ReviewList
                  products={listed}
                  onRemove={remove}
                  query={query}
                  onQueryChange={setQuery}
                  suggestions={suggestions}
                  onAdd={add}
                />
              </FormScroll>
            </View>
            <View style={styles.footer}>
              <Button
                label={t('discover.photo.confirm', { count: items.length })}
                isDisabled={items.length === 0}
                onPress={() => confirm(state.recognized)}
                testID="discover-photo-confirm"
              />
            </View>
          </>
        );
      case 'empty':
        return (
          <EmptyState
            icon="camera"
            title={t('discover.photo.emptyTitle')}
            message={t('discover.photo.emptyText')}
            action={{ label: t('discover.photo.retake'), onPress: retake }}
            secondaryAction={{
              label: t('discover.photo.manual'),
              onPress: () => chooseByHand('nothing_found'),
            }}
            testID="discover-photo-empty"
          />
        );
      case 'offline':
        return (
          <EmptyState
            icon="off"
            title={t('discover.photo.offlineTitle')}
            message={t('discover.photo.offlineText')}
            action={{ label: t('discover.photo.manual'), onPress: () => chooseByHand('offline') }}
            testID="discover-photo-offline"
          />
        );
      case 'error':
        return (
          <ErrorState
            icon="camera"
            title={t('discover.photo.errorTitle')}
            onRetry={() => retry(state.code, state.photo)}
            testID="discover-photo-error"
          />
        );
    }
  };

  return (
    <Screen hasTopInset hasBottomInset testID="screen-C4">
      <View style={styles.header}>
        <IconButton
          icon="close"
          accessibilityLabel={t('common.a11y.close')}
          onPress={close}
          testID="discover-photo-close"
        />
      </View>
      {body()}
    </Screen>
  );
};
