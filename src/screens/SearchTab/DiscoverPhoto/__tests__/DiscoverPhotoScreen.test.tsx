import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Camera, type PermissionResponse } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { AppState, type AppStateStatus, Linking } from 'react-native';

import { DEFAULT_PANTRY } from '~/domain/discover/match';
import { DiscoverPhotoScreen } from '~/screens/SearchTab/DiscoverPhoto';
import { AiError, recognizeProducts } from '~/shared/api/ai';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { useNetworkStore } from '~/shared/store/network';
import { usePaywallGateStore } from '~/shared/store/paywallGate';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useToastStore } from '~/shared/store/toast';

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  dismiss: jest.fn(),
  canGoBack: () => true,
  canDismiss: () => true,
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useIsFocused: () => true,
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/api/ai', () => {
  const actual = jest.requireActual('~/shared/api/ai');
  return { ...actual, recognizeProducts: jest.fn() };
});

// The live viewfinder: a plain view that is ready at once and hands its ref a `takePictureAsync`.
const mockTakePicture = jest.fn();
jest.mock('expo-camera', () => {
  const { createElement, forwardRef, useEffect, useImperativeHandle } =
    jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const CameraView = forwardRef(
    ({ onCameraReady, ...props }: { onCameraReady?: () => void }, ref) => {
      useImperativeHandle(ref, () => ({
        takePictureAsync: (options: unknown) => mockTakePicture(options),
      }));
      useEffect(() => onCameraReady?.(), [onCameraReady]);
      return createElement(View, props);
    },
  );
  return {
    CameraView,
    Camera: {
      requestCameraPermissionsAsync: jest.fn(() =>
        Promise.resolve({ granted: true, status: 'granted' }),
      ),
    },
  };
});

const PICTURE = { uri: 'file:///fridge.jpg', base64: 'aGVsbG8=', width: 1200, height: 1600 };

const LIBRARY_PHOTO = {
  canceled: false,
  assets: [{ uri: 'file:///fridge.jpg', base64: 'aGVsbG8=', mimeType: 'image/jpeg' }],
} as ImagePicker.ImagePickerResult;

const cameraAnswers = (status: 'granted' | 'denied') =>
  jest.mocked(Camera.requestCameraPermissionsAsync).mockResolvedValueOnce({
    granted: status === 'granted',
    status,
  } as PermissionResponse);

// The viewfinder is on screen; the shutter takes its picture.
const pressShutter = async () => {
  await screen.findByTestId('discover-photo-viewfinder');
  await fireEvent.press(screen.getByTestId('discover-photo-shutter'));
};

describe('DiscoverPhotoScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  afterEach(flushDelayedWrites);

  beforeEach(() => {
    jest.clearAllMocks();
    mockTakePicture.mockResolvedValue(PICTURE);
    useDiscoverStore.setState({ path: 'mood', products: ['milk'], pantry: [...DEFAULT_PANTRY] });
    useNetworkStore.setState({ isOnline: true });
    useToastStore.getState().hide();
    usePaywallGateStore.setState({ request: null });
  });

  it('C4 · camera allowed: the live viewfinder of the back camera, no system camera', async () => {
    await render(<DiscoverPhotoScreen />);

    const viewfinder = await screen.findByTestId('discover-photo-viewfinder');
    expect(viewfinder.props).toEqual(expect.objectContaining({ facing: 'back', mode: 'picture' }));
    expect(track).toHaveBeenCalledWith('camera_permission_result', {
      permission_status: 'granted',
    });
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    expect(mockTakePicture).not.toHaveBeenCalled();
  });

  it('C4 · the shutter takes the picture from the viewfinder and sends it to recognition', async () => {
    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: ['egg'], remaining: 19 });
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await screen.findByTestId('discover-photo-review');
    expect(mockTakePicture).toHaveBeenCalledWith({ quality: 0.4, base64: true });
    expect(track).toHaveBeenCalledWith('discover_photo_captured', { media_source: 'camera' });
    expect(recognizeProducts).toHaveBeenCalledWith(
      { image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' }, locale: 'uk' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('C4 · photo, recognition, corrections, «Підібрати · N» straight to C5', async () => {
    jest
      .mocked(recognizeProducts)
      .mockResolvedValueOnce({ productIds: ['egg', 'milk', 'salt', 'unknown'], remaining: 19 });
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await screen.findByTestId('discover-photo-review');
    // Salt is «Завжди є вдома»; an id this device does not know is left out.
    expect(screen.getByText('Знайшли 2 продукти')).toBeTruthy();
    expect(screen.queryByTestId('discover-photo-remove-salt')).toBeNull();

    await fireEvent.press(screen.getByTestId('discover-photo-remove-milk'));
    expect(track).toHaveBeenCalledWith('discover_photo_item_removed', { product_id: 'milk' });

    await fireEvent.changeText(screen.getByTestId('discover-photo-add'), 'помід');
    await fireEvent.press(screen.getByTestId('discover-photo-suggestion-tomato'));
    expect(track).toHaveBeenCalledWith('discover_photo_item_added', { product_id: 'tomato' });

    await fireEvent.press(screen.getByTestId('discover-photo-confirm'));
    expect(track).toHaveBeenCalledWith('discover_photo_confirmed', {
      recognized_count: 2,
      removed_count: 1,
      added_count: 1,
    });
    expect(screen.getByTestId('discover-photo-confirm')).toHaveTextContent('Підібрати · 2');
    // The photo's products replace the ticked ones; «Що є вдома» takes C4's place under C5.
    expect(useDiscoverStore.getState().products).toEqual(['egg', 'tomato']);
    expect(useDiscoverStore.getState().path).toBe('products');
    expect(track).toHaveBeenCalledWith(
      'discover_submitted',
      expect.objectContaining({ path: 'photo', products_count: 2 }),
    );
    expect(mockRouter.replace).toHaveBeenCalledWith('/discover/products');
    expect(mockRouter.push).toHaveBeenCalledWith('/discover/results');
  });

  it('C4 · camera refused: an explanation, the gallery and the settings; allowed later, the viewfinder', async () => {
    cameraAnswers('denied');
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce(LIBRARY_PHOTO);
    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: ['egg'], remaining: 19 });
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    let onAppState: ((next: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      onAppState = listener;
      return { remove: jest.fn() };
    });
    await render(<DiscoverPhotoScreen />);

    await screen.findByTestId('discover-photo-denied');
    expect(track).toHaveBeenCalledWith('camera_permission_result', { permission_status: 'denied' });
    expect(screen.queryByTestId('discover-photo-viewfinder')).toBeNull();

    await fireEvent.press(screen.getByTestId('discover-photo-settings'));
    expect(openSettings).toHaveBeenCalled();

    // Back from the settings with the camera allowed: the viewfinder, no second event.
    cameraAnswers('granted');
    await act(async () => onAppState?.('active'));
    await screen.findByTestId('discover-photo-viewfinder');
    expect(track).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('discover-photo-gallery'));
    await screen.findByTestId('discover-photo-review');
    expect(track).toHaveBeenCalledWith('discover_photo_captured', { media_source: 'gallery' });
  });

  it('C4 · nothing found: «Зняти ще раз» returns to the viewfinder, «Обрати вручну» opens «Що є вдома»', async () => {
    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: [], remaining: 19 });
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await screen.findByTestId('discover-photo-empty');
    await fireEvent.press(screen.getByText('Зняти ще раз'));
    expect(track).toHaveBeenCalledWith('discover_photo_retried', { reason: 'nothing_found' });
    await screen.findByTestId('discover-photo-viewfinder');

    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: [], remaining: 18 });
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce(LIBRARY_PHOTO);
    await fireEvent.press(screen.getByTestId('discover-photo-gallery'));
    await screen.findByTestId('discover-photo-empty');
    await fireEvent.press(screen.getByText('Обрати вручну'));
    expect(track).toHaveBeenCalledWith('discover_photo_failed', { reason: 'nothing_found' });
    expect(mockRouter.replace).toHaveBeenCalledWith('/discover/products');
  });

  it('C4 · no network: no request, «Обрати вручну»', async () => {
    useNetworkStore.setState({ isOnline: false });
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await screen.findByTestId('discover-photo-offline');
    expect(recognizeProducts).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Обрати вручну'));
    expect(track).toHaveBeenCalledWith('discover_photo_failed', { reason: 'offline' });
    expect(useDiscoverStore.getState().path).toBe('products');
    expect(mockRouter.replace).toHaveBeenCalledWith('/discover/products');
  });

  it('C4 · «Скасувати» while recognising returns to the viewfinder', async () => {
    jest.mocked(recognizeProducts).mockImplementationOnce(
      (_input, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => reject(new AiError('cancelled')));
        }),
    );
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await screen.findByTestId('discover-photo-recognizing');
    await fireEvent.press(screen.getByTestId('discover-photo-cancel'));
    expect(track).toHaveBeenCalledWith('discover_photo_cancelled');
    await screen.findByTestId('discover-photo-viewfinder');
  });

  it('J1 · the daily limit shows the toast; no subscription opens the paywall', async () => {
    jest.mocked(recognizeProducts).mockRejectedValueOnce(new AiError('limit_reached', 20));
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await waitFor(() => expect(track).toHaveBeenCalledWith('ai_limit_reached'));
    expect(useToastStore.getState().message).toBe('Ліміт на сьогодні вичерпано, оновиться завтра');
    expect(screen.getByTestId('discover-photo-viewfinder')).toBeTruthy();

    jest.mocked(recognizeProducts).mockRejectedValueOnce(new AiError('subscription_required'));
    await pressShutter();
    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: '/paywall',
        params: { trigger: 'ai_feature' },
      }),
    );
    expect(usePaywallGateStore.getState().request?.trigger).toBe('ai_feature');
  });

  it('J2 · a failed recognition shows the error; «Спробувати ще» sends the photo again', async () => {
    jest.mocked(recognizeProducts).mockRejectedValueOnce(new AiError('unavailable'));
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await screen.findByTestId('discover-photo-error');
    expect(track).toHaveBeenCalledWith('error_shown', { screen: 'C4', error_code: 'unavailable' });

    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: ['egg'], remaining: 18 });
    await fireEvent.press(screen.getByText('Спробувати ще'));
    expect(track).toHaveBeenCalledWith('retry_tapped', { screen: 'C4', error_code: 'unavailable' });
    await screen.findByTestId('discover-photo-review');
    expect(recognizeProducts).toHaveBeenCalledTimes(2);
  });

  it('J2 · a picture the camera could not take: the error, «Спробувати ще» back to the viewfinder', async () => {
    mockTakePicture.mockRejectedValueOnce(new Error('camera busy'));
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await screen.findByTestId('discover-photo-error');
    expect(track).toHaveBeenCalledWith('error_shown', { screen: 'C4', error_code: 'bad_request' });
    expect(track).not.toHaveBeenCalledWith('discover_photo_captured', expect.anything());
    expect(recognizeProducts).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Спробувати ще'));
    await screen.findByTestId('discover-photo-viewfinder');
  });

  it('«назад» on the camera goes back to the entry; «×» leaves the whole flow', async () => {
    await render(<DiscoverPhotoScreen />);
    await screen.findByTestId('discover-photo-camera');
    expect(screen.getByText('Сфотографувати продукти')).toBeTruthy();
    expect(screen.getByText('Сфотографуй продукти')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('discover-photo-back'));
    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'C4', method: 'button' });
    expect(mockRouter.back).toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('discover-photo-close'));
    expect(track).toHaveBeenCalledWith('discover_wizard_closed', { at: 'photo' });
    expect(mockRouter.dismiss).toHaveBeenCalledWith(2);
  });

  it('C4 · «назад» on the found products returns to the camera, not out of the flow', async () => {
    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: ['egg'], remaining: 19 });
    await render(<DiscoverPhotoScreen />);

    await pressShutter();
    await screen.findByTestId('discover-photo-review');
    expect(screen.getByTestId('discover-photo-back')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('discover-photo-back'));
    await screen.findByTestId('discover-photo-viewfinder');
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
