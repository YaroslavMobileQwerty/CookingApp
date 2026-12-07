import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { useNetworkStore } from '~/shared/store/network';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { OfflineBannerProps } from './types';

// J2 · смужка «Немає мережі» at the top of a screen that needs the network. Hidden while online.
export const OfflineBanner = ({ screen, onPress, onTrack }: OfflineBannerProps) => {
  const { t } = useTranslation();
  const isOnline = useNetworkStore(state => state.isOnline);
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isPressed });

  if (isOnline) return null;

  const handlePress = () => {
    onTrack('offline_banner_tapped', { screen });
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('offline.banner')}
      accessibilityHint={t('offline.bannerHint')}
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.banner}
      testID="offline-banner"
    >
      <StyledText variant="bodySm" onInverse isCentered>
        {t('offline.banner')}
      </StyledText>
    </Pressable>
  );
};
