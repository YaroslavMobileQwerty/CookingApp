import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { Screen } from '~/shared/ui/components/Screen';
import { Icon } from '~/shared/ui/icons/Icon';
import { DiscoverHeader } from '~/widgets/DiscoverHeader';
import { SketchIcon } from '~/widgets/SketchIcon';

import { PathCard } from './sections/PathCard';
import styles from './styles';

// The pot of «Під настрій і час» fills most of its drawing, under the clock badge.
const MOOD_POT_SHARE = 96 / 118;

// C3 · «Не знаю, що хочу», вхід (docs/06-interactions/C-search.md): three paths, each in its own
// dish ink; each leads straight to C5.
export const DiscoverEntryScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const setPath = useDiscoverStore(state => state.setPath);
  const { requireSubscription } = usePaywallGate();

  const leave = useCallback(() => {
    track('discover_wizard_closed', { at: 'entry' });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        leave();
        return true;
      });
      return () => subscription.remove();
    }, [leave]),
  );

  const openProducts = () => {
    track('discover_path_selected', { path: 'products' });
    setPath('products');
    router.push('/discover/products');
  };

  // An AI function: without the subscription J1 opens first (`ai_feature`).
  const openPhoto = () => {
    track('discover_path_selected', { path: 'photo' });
    requireSubscription('ai_feature', () => {
      track('discover_photo_opened');
      router.push('/discover/photo');
    });
  };

  const openMood = () => {
    track('discover_path_selected', { path: 'mood' });
    setPath('mood');
    router.push('/discover/mood');
  };

  const art = theme.metrics.discoverPathArt;

  return (
    <Screen hasTopInset hasBottomInset testID="screen-C3">
      <ScrollView contentContainerStyle={styles.content}>
        <DiscoverHeader
          onBack={leave}
          title={t('discover.entry.title')}
          subtitle={t('discover.entry.subtitle')}
          testID="discover-entry"
        />
        <View style={styles.cards}>
          <PathCard
            title={t('discover.entry.products')}
            text={t('discover.entry.productsText')}
            ink="first"
            art={<SketchIcon art="home" size={art} ink="first" />}
            onPress={openProducts}
            testID="discover-path-products"
          />
          <PathCard
            title={t('discover.entry.photo')}
            text={t('discover.entry.photoText')}
            ink="second"
            art={<SketchIcon art="photo" size={art} ink="second" />}
            onPress={openPhoto}
            testID="discover-path-photo"
          />
          <PathCard
            title={t('discover.entry.mood')}
            text={t('discover.entry.moodText')}
            ink="third"
            art={
              <View style={styles.moodArt}>
                <View style={styles.moodPot}>
                  <SketchIcon art="soup" size={art * MOOD_POT_SHARE} ink="third" />
                </View>
                <View style={styles.moodClock}>
                  <Icon name="clock" size={theme.metrics.discoverPathBadgeGlyph} ink="third" />
                </View>
              </View>
            }
            onPress={openMood}
            testID="discover-path-mood"
          />
        </View>
      </ScrollView>
    </Screen>
  );
};
