import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { reportError } from '~/shared/services/crashReporting';
import { Viewfinder } from '~/shared/services/photo';
import { Button } from '~/shared/ui/components/Button';
import { useReduceMotion } from '~/shared/ui/motion';

import styles from './styles';
import type { CaptureStateProps } from './types';

// C4 · the camera side, under the screen's header: the live viewfinder (back camera) with white
// corner marks, «Зняти» and «Галерея» under it. Without the camera permission: «Обрати з
// галереї» and «Відкрити налаштування» (the header says why).
export const CaptureState = ({
  isDenied,
  isActive,
  isShooting,
  viewfinderRef,
  onShutter,
  onGallery,
  onOpenSettings,
}: CaptureStateProps) => {
  const { t } = useTranslation();
  const isReducedMotion = useReduceMotion();
  // expo-camera takes a picture only once the preview runs; a camera that cannot start (a
  // simulator, a camera busy elsewhere) leaves the shutter off and the gallery open.
  const [isReady, setIsReady] = useState(false);

  if (isDenied) {
    return (
      <View style={styles.denied} testID="discover-photo-denied">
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
    );
  }

  return (
    <View style={styles.root} testID="discover-photo-camera">
      <View style={styles.frame}>
        <Viewfinder
          ref={viewfinderRef}
          style={styles.viewfinder}
          facing="back"
          mode="picture"
          active={isActive}
          animateShutter={!isReducedMotion}
          onCameraReady={() => setIsReady(true)}
          onMountError={event => reportError(event.message, 'discoverPhoto.viewfinder')}
          testID="discover-photo-viewfinder"
        />
        <View pointerEvents="none" style={[styles.corner, styles.topLeft]} />
        <View pointerEvents="none" style={[styles.corner, styles.topRight]} />
        <View pointerEvents="none" style={[styles.corner, styles.bottomLeft]} />
        <View pointerEvents="none" style={[styles.corner, styles.bottomRight]} />
      </View>
      <View style={styles.actions}>
        <Button
          label={t('discover.photo.shutter')}
          icon="camera"
          isDisabled={!isReady || isShooting}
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
    </View>
  );
};
