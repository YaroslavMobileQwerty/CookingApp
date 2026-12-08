import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BackHandler,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { track } from '~/shared/services/analytics';
import { usePreferencesStore } from '~/shared/store/preferences';
import { Button } from '~/shared/ui/components/Button';
import { ProgressDots } from '~/shared/ui/components/ProgressDots';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';

import { OnboardingScene } from './sections/OnboardingScene';
import styles from './styles';

const SLIDES = ['parallel', 'notebook', 'discover'] as const;
const LAST_INDEX = SLIDES.length - 1;
const SCREEN_CODE = 'A2';

// A2 · Онбординг (docs/06-interactions/A-entry.md): three slides, then A3. The top of each slide
// is a scene from the real interface, the title and text sit under it.
export const OnboardingScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const isReducedMotion = useReducedMotion();
  const markOnboardingPassed = usePreferencesStore(state => state.markOnboardingPassed);
  const pagerRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);

  // Back from a later slide goes to the previous slide, so the edge swipe that would leave the
  // screen is on only for the first one.
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: index === 0 });
  }, [navigation, index]);

  const showSlide = useCallback(
    (next: number) => {
      setIndex(next);
      pagerRef.current?.scrollTo({ x: next * width, animated: !isReducedMotion });
    },
    [width, isReducedMotion],
  );

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        track('nav_back_tapped', { screen: SCREEN_CODE, method: 'hardware' });
        if (index === 0) return false;
        showSlide(index - 1);
        return true;
      });
      return () => subscription.remove();
    }, [index, showSlide]),
  );

  const handleSwipeEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next === index || next < 0 || next > LAST_INDEX) return;
    setIndex(next);
    track('onboarding_slide_viewed', { index: next, method: 'swipe' });
  };

  const finish = () => {
    markOnboardingPassed();
    router.push('/tastes');
  };

  const handleNext = () => {
    if (index === LAST_INDEX) {
      track('onboarding_completed');
      finish();
      return;
    }
    showSlide(index + 1);
    track('onboarding_slide_viewed', { index: index + 1, method: 'button' });
  };

  const handleSkip = () => {
    track('onboarding_skipped', { at_index: index });
    finish();
  };

  return (
    <Screen hasBottomInset testID="screen-A2">
      <View style={styles.header}>
        <Button
          label={t('entry.onboarding.skip')}
          onPress={handleSkip}
          variant="ghost"
          size="md"
          testID="onboarding-skip"
        />
      </View>
      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleSwipeEnd}
        testID="onboarding-pager"
      >
        {SLIDES.map((slide, slideIndex) => (
          <View key={slide} style={styles.slide} testID={`onboarding-slide-${slide}`}>
            {/* A new key when the slide comes into view replays its scene from the start. */}
            <OnboardingScene
              key={`${slide}-${slideIndex === index}`}
              slide={slide}
              isActive={slideIndex === index}
              testID={`onboarding-scene-${slide}`}
            />
            <StyledText variant="titleLg" isCentered accessibilityRole="header">
              {t(`entry.onboarding.slides.${slide}.title`)}
            </StyledText>
            <StyledText variant="bodyLg" isCentered>
              {t(`entry.onboarding.slides.${slide}.text`)}
            </StyledText>
          </View>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <ProgressDots
          total={SLIDES.length}
          current={index}
          accessibilityLabel={t('entry.onboarding.progress', {
            current: index + 1,
            total: SLIDES.length,
          })}
          testID="onboarding-dots"
        />
        <View style={styles.next}>
          <Button
            label={t(index === LAST_INDEX ? 'entry.onboarding.start' : 'entry.onboarding.next')}
            onPress={handleNext}
            testID="onboarding-next"
          />
        </View>
      </View>
    </Screen>
  );
};
