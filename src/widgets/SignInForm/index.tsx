import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { AuthCancelledError, type AuthMethod, type SignInResult } from '~/shared/api/auth';
import { authErrorCode, useLinkProvider } from '~/shared/api/mutations/signIn';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Toast } from '~/shared/ui/components/Toast';

import styles from './styles';
import type { SignInFormProps } from './types';

// The A4 · Авторизація form (docs/06-interactions/A-entry.md): the `/sign-in` screen and the sheet
// a guest sees before an action that needs an account. Signing in links the identity to the
// anonymous account the app already runs as.
export const SignInForm = ({ title, onSucceeded, onSkip, onTrack }: SignInFormProps) => {
  const { t } = useTranslation();
  const linkProvider = useLinkProvider();
  const [failure, setFailure] = useState<{ retry: () => void } | null>(null);

  const isBusy = linkProvider.isPending;

  const succeed = (method: AuthMethod, result: SignInResult) => {
    onTrack('auth_succeeded', { method, is_new_user: result.isNewUser });
    onSucceeded();
  };

  const fail = (method: AuthMethod, error: unknown, retry: () => void) => {
    onTrack('auth_failed', { method, error_code: authErrorCode(error) });
    setFailure({ retry });
  };

  const handleProvider = (method: AuthMethod) => {
    setFailure(null);
    onTrack('auth_method_tapped', { method });
    linkProvider.mutate(method, {
      onSuccess: result => succeed(method, result),
      onError: error => {
        // Closing the system window leaves the screen as it was, with no message.
        if (error instanceof AuthCancelledError) onTrack('auth_cancelled', { method });
        else fail(method, error, () => handleProvider(method));
      },
    });
  };

  const handleSkip = () => {
    onTrack('auth_skipped');
    onSkip?.();
  };

  const handleLegal = (doc: 'terms' | 'privacy') => {
    onTrack('legal_link_opened', { doc });
    // The in-app browser and the documents' addresses come with the legal pages (phase 6).
  };

  return (
    <View style={styles.container}>
      <View style={styles.intro}>
        <StyledText variant="titleXl" accent accessibilityRole="header">
          {title}
        </StyledText>
        <StyledText variant="bodyLg">{t('entry.signIn.body')}</StyledText>
      </View>
      <View style={styles.methods}>
        {Platform.OS === 'ios' && (
          <Button
            label={t('entry.signIn.apple')}
            icon="apple"
            variant="secondary"
            onPress={() => handleProvider('apple')}
            isDisabled={isBusy}
            isLoading={linkProvider.isPending && linkProvider.variables === 'apple'}
            testID="sign-in-apple"
          />
        )}
        <Button
          label={t('entry.signIn.google')}
          icon="google"
          variant="secondary"
          onPress={() => handleProvider('google')}
          isDisabled={isBusy}
          isLoading={linkProvider.isPending && linkProvider.variables === 'google'}
          testID="sign-in-google"
        />
        {failure && (
          <Toast
            message={t('entry.signIn.failed')}
            actionLabel={t('common.retry')}
            onAction={failure.retry}
            testID="sign-in-failed"
          />
        )}
      </View>
      <View style={styles.bottom}>
        {onSkip && (
          <Button
            label={t('entry.signIn.skip')}
            variant="ghost"
            onPress={handleSkip}
            isDisabled={isBusy}
            testID="sign-in-skip"
          />
        )}
        <StyledText variant="meta" secondary isCentered>
          {t('entry.signIn.legalPrefix')}
          <StyledText
            variant="meta"
            accent
            accessibilityRole="link"
            onPress={() => handleLegal('terms')}
            testID="sign-in-terms"
          >
            {t('entry.signIn.terms')}
          </StyledText>
          {t('entry.signIn.legalJoin')}
          <StyledText
            variant="meta"
            accent
            accessibilityRole="link"
            onPress={() => handleLegal('privacy')}
            testID="sign-in-privacy"
          >
            {t('entry.signIn.privacy')}
          </StyledText>
          {t('entry.signIn.legalSuffix')}
        </StyledText>
      </View>
    </View>
  );
};
