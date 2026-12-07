import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { reportError } from '~/shared/services/crashReporting';
import { Viewfinder } from '~/shared/services/photo';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { useReduceMotion } from '~/shared/ui/motion';

import styles from './styles';
import type { CaptureStateProps } from './types';

// C4 · the camera side: the live viewfinder (back camera) with the shutter under it, and «Галерея»
// for the system picker. Without the camera permission: why, «Обрати з галереї» and «Відкрити
// налаштування».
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
  const variantStyles = styles.useVariants({ isDenied });

  const text = (
    <View style={variantStyles.text}>
      <StyledText variant="titleMd" accessibilityRole="header" isCentered>
        {isDenied ? t('discover.photo.deniedTitle') : t('discover.photo.title')}
      </StyledText>
      <StyledText variant="body" secondary isCentered>
        {isDenied ? t('discover.photo.deniedText') : t('discover.photo.hint')}
      </StyledText>
    </View>
  );

  if (isDenied) {
    return (
      <View style={variantStyles.root} testID="discover-photo-denied">
        {text}
        <View style={variantStyles.actions}>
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
      </View>
    );
  }

  return (
    <View style={variantStyles.root} testID="discover-photo-camera">
      {text}
      <View style={variantStyles.frame}>
        <Viewfinder
          ref={viewfinderRef}
          style={variantStyles.viewfinder}
          facing="back"
          mode="picture"
          active={isActive}
          animateShutter={!isReducedMotion}
          onCameraReady={() => setIsReady(true)}
          onMountError={event => reportError(event.message, 'discoverPhoto.viewfinder')}
          testID="discover-photo-viewfinder"
        />
      </View>
      <View style={variantStyles.actions}>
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
