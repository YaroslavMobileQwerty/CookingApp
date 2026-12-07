import { Camera, type CameraCapturedPicture, type PermissionResponse } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';

import { Linking } from 'react-native';

import i18n from '~/shared/i18n';
import {
  pickPhoto,
  requestCameraAccess,
  takeViewfinderPhoto,
  type ViewfinderRef,
} from '~/shared/services/photo';
import { useToastStore } from '~/shared/store/toast';

jest.mock('expo-camera', () => ({
  CameraView: () => null,
  Camera: {
    requestCameraPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  },
}));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

// Only `takePictureAsync` of the viewfinder is used.
const viewfinderGiving = (takePictureAsync: () => Promise<CameraCapturedPicture>) =>
  ({ takePictureAsync }) as unknown as ViewfinderRef;

describe('pickPhoto', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useToastStore.setState({ message: null, action: null });
  });

  it('F7 · takes a photo with the camera once it is allowed', async () => {
    await expect(pickPhoto('camera')).resolves.toEqual({ uri: 'file:///camera.jpg' });
    expect(ImagePicker.requestCameraPermissionsAsync).toHaveBeenCalled();
  });

  it('F7 · picks from the gallery without asking for a permission', async () => {
    await expect(pickPhoto('library')).resolves.toEqual({ uri: 'file:///library.jpg' });
    expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  });

  it('returns nothing when the camera is refused or the picker is closed', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as ImagePicker.CameraPermissionResponse);
    await expect(pickPhoto('camera')).resolves.toBeNull();

    jest
      .mocked(ImagePicker.launchImageLibraryAsync)
      .mockResolvedValueOnce({ canceled: true, assets: null });
    await expect(pickPhoto('library')).resolves.toBeNull();
  });

  it('E2 · crops editor photos to 4:3', async () => {
    await pickPhoto('library', { isCropped: true });
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, aspect: [4, 3] }),
    );
  });

  it('П10 · a photo for the sync queue is copied out of the picker cache', async () => {
    const photo = await pickPhoto('library', { isCropped: true, isForSync: true });
    expect(photo?.uri).toMatch(/^file:\/\/\/documents\/pending-photos\/.+\.jpg$/);
  });

  it('F7 · a refused camera says so and offers the system settings', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as ImagePicker.CameraPermissionResponse);

    await expect(pickPhoto('camera')).resolves.toBeNull();

    const { message, action } = useToastStore.getState();
    expect(message).toBe('Немає доступу до камери');
    expect(action?.label).toBe('Відкрити налаштування');
    action?.onPress();
    expect(openSettings).toHaveBeenCalled();
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });
});

describe('C4 · photos for recognition', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('comes back as base64 with its type', async () => {
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///fridge.jpg', base64: 'aGVsbG8=', mimeType: 'image/jpeg' }],
    } as ImagePicker.ImagePickerResult);

    await expect(pickPhoto('camera', { isForRecognition: true })).resolves.toEqual({
      uri: 'file:///fridge.jpg',
      base64: 'aGVsbG8=',
      mimeType: 'image/jpeg',
    });
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledWith(
      expect.objectContaining({ base64: true }),
    );
  });

  it('reports the answer to the camera prompt', async () => {
    await expect(requestCameraAccess()).resolves.toBe('granted');
    jest.mocked(Camera.requestCameraPermissionsAsync).mockResolvedValueOnce({
      granted: false,
      status: 'denied',
    } as PermissionResponse);
    await expect(requestCameraAccess()).resolves.toBe('denied');
    expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  });

  it('takes the viewfinder picture as base64 at the recognition quality', async () => {
    const takePictureAsync = jest.fn(() =>
      Promise.resolve({
        uri: 'file:///fridge.jpg',
        base64: 'aGVsbG8=',
        width: 1200,
        height: 1600,
        format: 'jpg',
      } as CameraCapturedPicture),
    );

    await expect(takeViewfinderPhoto(viewfinderGiving(takePictureAsync))).resolves.toEqual({
      uri: 'file:///fridge.jpg',
      base64: 'aGVsbG8=',
      mimeType: 'image/jpeg',
    });
    expect(takePictureAsync).toHaveBeenCalledWith({ quality: 0.4, base64: true });
  });

  it('gives nothing when the viewfinder is gone or fails', async () => {
    await expect(takeViewfinderPhoto(null)).resolves.toBeNull();
    const failing = viewfinderGiving(() => Promise.reject(new Error('camera busy')));
    await expect(takeViewfinderPhoto(failing)).resolves.toBeNull();
  });
});
