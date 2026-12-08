import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { DiscoverBannerProps } from './types';

// Built into the app, so the card shows offline. CC BY (assets/images/README.md).
const DISCOVER_PHOTO = require('../../../assets/images/discover.jpg');

// «Не знаю, що хочу»: the photo card into C3, on C1 and on B1.
export const DiscoverBanner = ({ onPress, isCompact = false, testID }: DiscoverBannerProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const variantStyles = styles.useVariants({ isCompact });

  return (
    <View style={variantStyles.root}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('search.discoverBanner.title')}. ${t('search.discoverBanner.hint')}`}
        onPress={onPress}
        style={({ pressed }) => [variantStyles.card, pressed && variantStyles.pressed]}
        testID={testID}
      >
        <Image
          source={DISCOVER_PHOTO}
          style={variantStyles.photo}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <View style={variantStyles.shade} />
        <View style={variantStyles.body}>
          <View style={variantStyles.text}>
            <StyledText variant="heading" onInverse>
              {t('search.discoverBanner.title')}
            </StyledText>
            <StyledText variant="caption" onInverse>
              {t('search.discoverBanner.hint')}
            </StyledText>
          </View>
          <View style={variantStyles.go}>
            <Icon name="chev" size={theme.metrics.iconButtonSmGlyph} />
          </View>
        </View>
      </Pressable>
      {/* The photo's licence (CC BY) asks for its author's name next to it. */}
      <View style={variantStyles.credit}>
        <StyledText variant="micro" secondary testID={`${testID}-credit`}>
          {t('search.discoverBanner.credit')}
        </StyledText>
      </View>
    </View>
  );
};
