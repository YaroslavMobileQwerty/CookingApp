import { useFocusEffect, useRouter } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { track } from '~/shared/services/analytics';
import { Button } from '~/shared/ui/components/Button';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';

// Built into the app, so the screen works offline.
const WELCOME_VIDEO = require('../../../../assets/video/welcome.mp4');

// The video pauses while the app is in the background.
const useIsInForeground = () => {
  const [isInForeground, setIsInForeground] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setIsInForeground(state !== 'background'),
    );
    return () => subscription.remove();
  }, []);
  return isInForeground;
};

// A1 · Привітання (docs/06-interactions/A-entry.md).
export const WelcomeScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const isReducedMotion = useReducedMotion();
  const isInForeground = useIsInForeground();
  const [isFocused, setIsFocused] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      // Light status bar over the dark video; the app's dark one returns when A1 is left.
      setStatusBarStyle('light');
      return () => {
        setIsFocused(false);
        setStatusBarStyle('dark');
      };
    }, []),
  );

  // Muted and looping. Under Reduce Motion the first frame stays still.
  const player = useVideoPlayer(WELCOME_VIDEO, created => {
    created.loop = true;
    created.muted = true;
  });

  const shouldPlay = isFocused && isInForeground && !isReducedMotion;
  useEffect(() => {
    if (shouldPlay) player.play();
    else player.pause();
  }, [player, shouldPlay]);

  const handleStart = () => {
    track('welcome_start_tapped');
    router.push('/onboarding');
  };

  const handleSignIn = () => {
    track('welcome_sign_in_tapped');
    router.push('/sign-in');
  };

  return (
    <Screen hasTopInset={false} testID="screen-A1">
      <VideoView
        player={player}
        style={styles.video}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
        accessible={false}
        testID="welcome-video"
      />
      <View style={styles.scrim} />
      <View style={styles.content}>
        <View style={styles.quote}>
          <StyledText variant="display" onInverse isCentered accessibilityRole="header">
            {t('entry.welcome.quote')}
          </StyledText>
        </View>
        <View style={styles.actions}>
          <Button label={t('entry.welcome.start')} onPress={handleStart} testID="welcome-start" />
          <Button
            label={t('entry.welcome.signIn')}
            onPress={handleSignIn}
            variant="secondary"
            testID="welcome-sign-in"
          />
        </View>
      </View>
    </Screen>
  );
};
