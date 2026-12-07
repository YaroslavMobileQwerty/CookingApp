import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';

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

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/api/ai', () => {
  const actual = jest.requireActual('~/shared/api/ai');
  return { ...actual, recognizeProducts: jest.fn() };
});

const PHOTO = {
  canceled: false,
  assets: [{ uri: 'file:///fridge.jpg', base64: 'aGVsbG8=', mimeType: 'image/jpeg' }],
} as ImagePicker.ImagePickerResult;

// The system camera opens as the screen opens; this is the photo it gives back.
const cameraGives = (result: ImagePicker.ImagePickerResult = PHOTO) =>
  jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce(result);

const closedCamera = { canceled: true, assets: null } as ImagePicker.ImagePickerResult;

describe('DiscoverPhotoScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  afterEach(flushDelayedWrites);

  beforeEach(() => {
    jest.clearAllMocks();
    useDiscoverStore.setState({ step: 1, products: [], pantry: [...DEFAULT_PANTRY] });
    useNetworkStore.setState({ isOnline: true });
    useToastStore.getState().hide();
    usePaywallGateStore.setState({ request: null });
  });

  it('C4 · camera allowed: photo, recognition, corrections, «Додати N продуктів» back to C3', async () => {
    cameraGives();
    jest
      .mocked(recognizeProducts)
      .mockResolvedValueOnce({ productIds: ['egg', 'milk', 'salt', 'unknown'], remaining: 19 });
    await render(<DiscoverPhotoScreen />);

    await screen.findByTestId('discover-photo-review');
    expect(track).toHaveBeenCalledWith('camera_permission_result', {
      permission_status: 'granted',
    });
    expect(track).toHaveBeenCalledWith('discover_photo_captured', { media_source: 'camera' });
    expect(recognizeProducts).toHaveBeenCalledWith(
      { image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' }, locale: 'uk' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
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
    expect(useDiscoverStore.getState().products).toEqual(['egg', 'tomato']);
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('C4 · camera refused: an explanation, the gallery and the settings', async () => {
    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({
      granted: false,
      status: 'denied',
    } as ImagePicker.CameraPermissionResponse);
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce(PHOTO);
    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: ['egg'], remaining: 19 });
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await render(<DiscoverPhotoScreen />);

    await screen.findByTestId('discover-photo-denied');
    expect(track).toHaveBeenCalledWith('camera_permission_result', { permission_status: 'denied' });
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('discover-photo-settings'));
    expect(openSettings).toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('discover-photo-gallery'));
    await screen.findByTestId('discover-photo-review');
    expect(track).toHaveBeenCalledWith('discover_photo_captured', { media_source: 'gallery' });
  });

  it('C4 · nothing found: «Зняти ще раз» opens the camera, «Обрати вручну» goes back to C3', async () => {
    cameraGives();
    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: [], remaining: 19 });
    await render(<DiscoverPhotoScreen />);

    await screen.findByTestId('discover-photo-empty');
    cameraGives(closedCamera);
    await fireEvent.press(screen.getByText('Зняти ще раз'));
    expect(track).toHaveBeenCalledWith('discover_photo_retried', { reason: 'nothing_found' });
    await screen.findByTestId('discover-photo-camera');
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledTimes(2);

    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: [], remaining: 18 });
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce(PHOTO);
    await fireEvent.press(screen.getByTestId('discover-photo-gallery'));
    await screen.findByTestId('discover-photo-empty');
    await fireEvent.press(screen.getByText('Обрати вручну'));
    expect(track).toHaveBeenCalledWith('discover_photo_failed', { reason: 'nothing_found' });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('C4 · no network: no request, «Обрати вручну»', async () => {
    useNetworkStore.setState({ isOnline: false });
    cameraGives();
    await render(<DiscoverPhotoScreen />);

    await screen.findByTestId('discover-photo-offline');
    expect(recognizeProducts).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Обрати вручну'));
    expect(track).toHaveBeenCalledWith('discover_photo_failed', { reason: 'offline' });
    expect(useDiscoverStore.getState().step).toBe(1);
  });

  it('C4 · «Скасувати» while recognising returns to the camera', async () => {
    cameraGives();
    jest.mocked(recognizeProducts).mockImplementationOnce(
      (_input, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => reject(new AiError('cancelled')));
        }),
    );
    await render(<DiscoverPhotoScreen />);

    await screen.findByTestId('discover-photo-recognizing');
    cameraGives(closedCamera);
    await fireEvent.press(screen.getByTestId('discover-photo-cancel'));
    expect(track).toHaveBeenCalledWith('discover_photo_cancelled');
    await screen.findByTestId('discover-photo-camera');
  });

  it('J1 · the daily limit shows the toast; no subscription opens the paywall', async () => {
    cameraGives();
    jest.mocked(recognizeProducts).mockRejectedValueOnce(new AiError('limit_reached', 20));
    await render(<DiscoverPhotoScreen />);

    await waitFor(() => expect(track).toHaveBeenCalledWith('ai_limit_reached'));
    expect(useToastStore.getState().message).toBe('Ліміт на сьогодні вичерпано, оновиться завтра');
    expect(screen.getByTestId('discover-photo-camera')).toBeTruthy();

    jest.mocked(recognizeProducts).mockRejectedValueOnce(new AiError('subscription_required'));
    cameraGives();
    await fireEvent.press(screen.getByTestId('discover-photo-shutter'));
    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: '/paywall',
        params: { trigger: 'ai_feature' },
      }),
    );
    expect(usePaywallGateStore.getState().request?.trigger).toBe('ai_feature');
  });

  it('J2 · a failed recognition shows the error; «Спробувати ще» sends the photo again', async () => {
    cameraGives();
    jest.mocked(recognizeProducts).mockRejectedValueOnce(new AiError('unavailable'));
    await render(<DiscoverPhotoScreen />);

    await screen.findByTestId('discover-photo-error');
    expect(track).toHaveBeenCalledWith('error_shown', { screen: 'C4', error_code: 'unavailable' });

    jest.mocked(recognizeProducts).mockResolvedValueOnce({ productIds: ['egg'], remaining: 18 });
    await fireEvent.press(screen.getByText('Спробувати ще'));
    expect(track).toHaveBeenCalledWith('retry_tapped', { screen: 'C4', error_code: 'unavailable' });
    await screen.findByTestId('discover-photo-review');
    expect(recognizeProducts).toHaveBeenCalledTimes(2);
  });

  it('«×» goes back to C3', async () => {
    await render(<DiscoverPhotoScreen />);
    await screen.findByTestId('discover-photo-camera');

    await fireEvent.press(screen.getByTestId('discover-photo-close'));
    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'C4', method: 'button' });
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
