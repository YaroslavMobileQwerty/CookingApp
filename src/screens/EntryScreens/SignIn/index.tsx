import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { track } from '~/shared/services/analytics';
import { usePreferencesStore } from '~/shared/store/preferences';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { SignInForm } from '~/widgets/SignInForm';

import styles from './styles';

const SCREEN_CODE = 'A4';

// A4 · Авторизація (docs/06-interactions/A-entry.md), the route. The same form opens as a sheet
// before an action that needs an account (`AuthGateSheet`).
export const SignInScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const markOnboardingPassed = usePreferencesStore(state => state.markOnboardingPassed);

  const finish = () => {
    markOnboardingPassed();
    router.dismissTo('/');
  };

  const handleBack = () => {
    track('nav_back_tapped', { screen: SCREEN_CODE, method: 'button' });
    router.back();
  };

  return (
    <Screen lined hasBottomInset testID="screen-A4">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={handleBack}
          testID="sign-in-back"
        />
      </View>
      <FormScroll>
        <SignInForm
          title={t('entry.signIn.title')}
          onSucceeded={finish}
          onSkip={finish}
          onTrack={track}
        />
      </FormScroll>
    </Screen>
  );
};
