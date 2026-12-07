import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';

import i18n from '~/shared/i18n';
import { useToastStore } from '~/shared/store/toast';

// Taking or picking a photo: of the dish (F7 · «Сфотографувати страву»), a recipe cover or a step
// photo in the editor (E2, E4 · «Камера / Галерея» → кадрування 4:3), and the products for
// recognition (C4 · Фото продуктів).

export type PhotoSource = 'camera' | 'library';

export interface PickedPhoto {
  uri: string;
  // With `isForRecognition`: the picture itself, base64 without a `data:` prefix.
  base64?: string;
  mimeType?: string;
}

export interface PickPhotoOptions {
  // The system crop step with a fixed 4:3 frame, for editor covers and step photos.
  isCropped?: boolean;
  // A square crop instead, for an avatar (I1).
  isSquare?: boolean;
  // C4: a smaller picture that comes back as base64, to send to the recognition.
  isForRecognition?: boolean;
}

// The answer to the system camera prompt (`camera_permission_result.permission_status`).
export type CameraPermission = 'granted' | 'denied' | 'undetermined';

const BASE_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.8,
};

const CROPPED_OPTIONS: ImagePicker.ImagePickerOptions = {
  ...BASE_OPTIONS,
  allowsEditing: true,
  aspect: [4, 3],
};

const SQUARE_OPTIONS: ImagePicker.ImagePickerOptions = {
  ...BASE_OPTIONS,
  allowsEditing: true,
  aspect: [1, 1],
};

// Enough detail to tell products apart while a camera picture stays at 1–3 MB.
const RECOGNITION_OPTIONS: ImagePicker.ImagePickerOptions = {
  ...BASE_OPTIONS,
  quality: 0.4,
  base64: true,
};

const DEFAULT_MIME_TYPE = 'image/jpeg';

// «Камера» without the camera permission: a toast that leads to the system settings; the gallery
// stays open to the user (decided 06.12.2026, Т27). Wherever a photo is picked.
const showCameraDenied = () =>
  useToastStore.getState().show(i18n.t('photoPick.cameraDenied'), {
    label: i18n.t('photoPick.openSettings'),
    onPress: () => void Linking.openSettings(),
  });

// C4 asks for the camera itself, so it can show its own «no access» state instead of the toast.
export const requestCameraAccess = async (): Promise<CameraPermission> => {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (permission.granted) return 'granted';
  // Compared as text: the SDK's `PermissionStatus` enum values are these strings.
  return String(permission.status) === 'undetermined' ? 'undetermined' : 'denied';
};

export const openAppSettings = (): void => void Linking.openSettings();

const optionsFor = ({
  isCropped = false,
  isSquare = false,
  isForRecognition = false,
}: PickPhotoOptions): ImagePicker.ImagePickerOptions => {
  if (isForRecognition) return RECOGNITION_OPTIONS;
  if (isSquare) return SQUARE_OPTIONS;
  return isCropped ? CROPPED_OPTIONS : BASE_OPTIONS;
};

// `null` when the user closes the camera or the gallery, or refuses the camera. The system
// gallery picker needs no permission.
export const pickPhoto = async (
  source: PhotoSource,
  pickOptions: PickPhotoOptions = {},
): Promise<PickedPhoto | null> => {
  const options = optionsFor(pickOptions);
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showCameraDenied();
      return null;
    }
  }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  if (!pickOptions.isForRecognition) return { uri: asset.uri };
  if (!asset.base64) return null;
  return { uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType ?? DEFAULT_MIME_TYPE };
};

// The `media_source` of the photo events: the analytics dictionary says «gallery».
export const mediaSource = (source: PhotoSource): 'camera' | 'gallery' =>
  source === 'library' ? 'gallery' : 'camera';
