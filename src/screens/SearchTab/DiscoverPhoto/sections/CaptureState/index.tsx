import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CaptureStateProps } from './types';

// C4 · the camera side: the shutter opens the system camera, «Галерея» the system picker. Without
// the camera permission: why, «Обрати з галереї» and «Відкрити налаштування».
export const CaptureState = ({
  isDenied,
  onShutter,
  onGallery,
  onOpenSettings,
}: CaptureStateProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root} testID={isDenied ? 'discover-photo-denied' : 'discover-photo-camera'}>
      <View style={styles.text}>
        <StyledText variant="titleMd" accessibilityRole="header" isCentered>
          {isDenied ? t('discover.photo.deniedTitle') : t('discover.photo.title')}
        </StyledText>
        <StyledText variant="body" secondary isCentered>
          {isDenied ? t('discover.photo.deniedText') : t('discover.photo.hint')}
        </StyledText>
      </View>
      {isDenied ? (
        <View style={styles.actions}>
          <Button
            label={t('discover.photo.pickGallery')}
            icon="photo"
            onPress={onGallery}
            testID="discover-photo-gallery"
          />
          <Button
            label={t('photoPick.openSettings')}
            variant="secondary"
            onPress={onOpenSettings}
            testID="discover-photo-settings"
          />
        </View>
      ) : (
        <View style={styles.actions}>
          <Button
            label={t('discover.photo.shutter')}
            icon="camera"
            onPress={onShutter}
            testID="discover-photo-shutter"
          />
          <Button
            label={t('discover.photo.gallery')}
            icon="photo"
            variant="secondary"
            onPress={onGallery}
            testID="discover-photo-gallery"
          />
        </View>
      )}
    </View>
  );
};
