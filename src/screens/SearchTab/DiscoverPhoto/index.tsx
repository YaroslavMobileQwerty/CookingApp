import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, BackHandler, View } from 'react-native';

import { RECOGNIZE_MIME_TYPES, type RecognizeMimeType } from '~/domain/ai/recognize';
import { productName } from '~/domain/products/catalog';
import type { RecipeLocale } from '~/domain/recipe/types';
import { normalizeName } from '~/domain/shopping/merge';
import { AiError, type AiFailure, recognizeProducts } from '~/shared/api/ai';
import { findProduct, listProducts } from '~/shared/api/products';
import { useDiscoverSubmit } from '~/shared/hooks/useDiscoverSubmit';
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
import { Screen } from '~/shared/ui/components/Screen';
import { DiscoverHeader } from '~/widgets/DiscoverHeader';

import { CaptureState } from './sections/CaptureState';
import { RecognizingState } from './sections/RecognizingState';
import { ReviewList } from './sections/ReviewList';
import type { ReviewProduct } from './sections/ReviewList/types';
import styles from './styles';

const SCREEN = 'C4';
// «×» leaves the flow: C4 and the entry under it.
const FLOW_SCREENS = 2;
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
// recognition on the server (`import` limit), the found products to correct, then «Підібрати · N»
// straight to C5. States: no camera access, recognising, nothing found, no network, error.
export const DiscoverPhotoScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language as RecipeLocale;
  const pantry = useDiscoverStore(state => state.pantry);
  const setProducts = useDiscoverStore(state => state.setProducts);
  const setPath = useDiscoverStore(state => state.setPath);
  const submit = useDiscoverSubmit();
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
  // The state for the hardware «назад», which is subscribed once per focus.
  const stateKind = useRef<PhotoState['kind']>(state.kind);
  useEffect(() => {
    stateKind.current = state.kind;
  }, [state.kind]);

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

  // «Обрати вручну»: the «Що є вдома» screen takes the place of C4.
  const toProducts = () => {
    setPath('products');
    router.replace('/discover/products');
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

  // «назад»: from the camera back to the entry; from any later state back to the camera.
  const goBack = useCallback(
    (method: 'button' | 'hardware') => {
      track('nav_back_tapped', { screen: SCREEN, method });
      pending.current?.abort();
      pending.current = null;
      const kind = stateKind.current;
      if (kind === 'camera' || kind === 'denied' || kind === 'asking') {
        if (router.canGoBack()) router.back();
        else router.replace('/discover');
        return;
      }
      setState({ kind: 'camera' });
    },
    [router],
  );

  // «×»: leaves the whole of «Не знаю, що хочу» (C4 and the entry under it).
  const close = () => {
    pending.current?.abort();
    track('discover_wizard_closed', { at: 'photo' });
    if (router.canDismiss()) router.dismiss(FLOW_SCREENS);
    else router.replace('/');
  };

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack('hardware');
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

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
    toProducts();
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
    // The photo's products replace the ones ticked on «Що є вдома», which C5 goes back to.
    setProducts(items);
    submit('photo');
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
        return null;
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

  const header = (
    <DiscoverHeader
      onBack={() => goBack('button')}
      onClose={close}
      path={t('discover.entry.photo')}
      title={
        state.kind === 'camera'
          ? t('discover.photo.title')
          : state.kind === 'denied'
            ? t('discover.photo.deniedTitle')
            : state.kind === 'review'
              ? t('discover.photo.foundTitle', { count: listed.length })
              : undefined
      }
      subtitle={
        state.kind === 'camera'
          ? t('discover.photo.hint')
          : state.kind === 'denied'
            ? t('discover.photo.deniedText')
            : state.kind === 'review'
              ? t('discover.photo.foundHint')
              : undefined
      }
      testID="discover-photo"
    />
  );

  if (state.kind === 'review') {
    return (
      <Screen hasTopInset hasBottomInset testID="screen-C4">
        <FormScroll testID="discover-photo-form">
          {header}
          <ReviewList
            products={listed}
            onRemove={remove}
            query={query}
            onQueryChange={setQuery}
            suggestions={suggestions}
            onAdd={add}
          />
        </FormScroll>
        <View style={styles.footer}>
          <Button
            label={t('discover.submitCount', { count: items.length })}
            isDisabled={items.length === 0}
            onPress={() => confirm(state.recognized)}
            testID="discover-photo-confirm"
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen hasTopInset hasBottomInset testID="screen-C4">
      <View style={styles.body}>
        {header}
        {body()}
      </View>
    </Screen>
  );
};
