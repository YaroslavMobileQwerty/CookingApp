import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import {
  EMAIL_CODE_LENGTH,
  isValidEmail,
  onlyDigits,
  RESEND_DELAY_MS,
} from '~/domain/account/email';
import { AuthCancelledError, type AuthMethod, type SignInResult } from '~/shared/api/auth';
import {
  authErrorCode,
  useLinkProvider,
  useSendEmailCode,
  useVerifyEmailCode,
} from '~/shared/api/mutations/signIn';
import { Button } from '~/shared/ui/components/Button';
import { useFormScroll } from '~/shared/ui/components/FormScroll';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Toast } from '~/shared/ui/components/Toast';
import { timing } from '~/shared/ui/motion';

import styles from './styles';
import type { SignInFormProps } from './types';

const SECOND_MS = 1000;

type Stage = 'methods' | 'email' | 'code';

// Seconds left until «Надіслати ще раз», derived from when it becomes available.
const useSecondsUntil = (availableAt: number | null) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (availableAt === null) return;
    const interval = setInterval(() => setNow(Date.now()), SECOND_MS);
    return () => clearInterval(interval);
  }, [availableAt]);
  if (availableAt === null) return 0;
  // `now` may be up to a second old right after a send; the delay caps what is shown.
  const left = Math.min(availableAt - now, RESEND_DELAY_MS);
  return Math.max(0, Math.ceil(left / SECOND_MS));
};

// The A4 · Авторизація form (docs/06-interactions/A-entry.md): the `/sign-in` screen and the sheet
// a guest sees before an action that needs an account. Signing in links the identity to the
// anonymous account the app already runs as.
export const SignInForm = ({ title, onSucceeded, onSkip, onTrack }: SignInFormProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const linkProvider = useLinkProvider();
  const sendCode = useSendEmailCode();
  const verifyCode = useVerifyEmailCode();

  const [stage, setStage] = useState<Stage>('methods');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [failure, setFailure] = useState<{ retry: () => void } | null>(null);
  const resendSeconds = useSecondsUntil(resendAt);
  const formScroll = useFormScroll();
  const codeActionsRef = useRef<ComponentRef<typeof View>>(null);

  // A4 · on a small screen the keyboard would cover «Надіслати код ще раз» under the code field.
  useEffect(() => {
    if (stage === 'code') formScroll?.reveal(codeActionsRef);
  }, [stage, formScroll]);

  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const isBusy = linkProvider.isPending || sendCode.isPending || verifyCode.isPending;

  const succeed = (method: AuthMethod, result: SignInResult) => {
    onTrack('auth_succeeded', { method, is_new_user: result.isNewUser });
    onSucceeded();
  };

  const fail = (method: AuthMethod, error: unknown, retry: () => void) => {
    onTrack('auth_failed', { method, error_code: authErrorCode(error) });
    setFailure({ retry });
  };

  const handleProvider = (method: 'apple' | 'google') => {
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

  const handleEmailMethod = () => {
    onTrack('auth_method_tapped', { method: 'email' });
    setStage('email');
  };

  const send = (onSent?: () => void) => {
    setFailure(null);
    sendCode.mutate(email.trim(), {
      onSuccess: () => {
        setResendAt(Date.now() + RESEND_DELAY_MS);
        onSent?.();
      },
      onError: error => fail('email', error, () => send(onSent)),
    });
  };

  const handleSendCode = () => {
    onTrack('auth_email_submitted');
    send(() => setStage('code'));
  };

  const handleResend = () => {
    onTrack('auth_code_resend_tapped');
    send();
  };

  const verify = (entered: string) => {
    setFailure(null);
    verifyCode.mutate(
      { email: email.trim(), code: entered },
      {
        onSuccess: result => {
          onTrack('auth_code_submitted', { is_valid: result !== null });
          if (result) {
            succeed('email', result);
            return;
          }
          setCode('');
          setCodeError(t('entry.signIn.codeInvalid'));
          const offset = theme.space.s8;
          shake.value = withSequence(
            withTiming(-offset, timing.fast),
            withTiming(offset, timing.fast),
            withTiming(0, timing.fast),
          );
        },
        onError: error => fail('email', error, () => verify(entered)),
      },
    );
  };

  const handleCodeChange = (text: string) => {
    const digits = onlyDigits(text);
    setCode(digits);
    setCodeError(undefined);
    if (digits.length === EMAIL_CODE_LENGTH) verify(digits);
  };

  const handleChangeEmail = () => {
    setCode('');
    setCodeError(undefined);
    setStage('email');
  };

  const handleSkip = () => {
    onTrack('auth_skipped');
    onSkip?.();
  };

  const handleLegal = (doc: 'terms' | 'privacy') => {
    onTrack('legal_link_opened', { doc });
    // The in-app browser and the documents' addresses come with the legal pages (phase 6).
  };

  const isEmailValid = isValidEmail(email);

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
        {stage === 'methods' && (
          <Button
            label={t('entry.signIn.email')}
            icon="mail"
            variant="secondary"
            onPress={handleEmailMethod}
            isDisabled={isBusy}
            testID="sign-in-email"
          />
        )}
        {stage === 'email' && (
          <View style={styles.form}>
            <TextInputField
              value={email}
              onChangeText={text => {
                setEmail(text);
                setEmailError(undefined);
              }}
              onBlur={() =>
                setEmailError(email && !isEmailValid ? t('entry.signIn.emailInvalid') : undefined)
              }
              onSubmitEditing={() => isEmailValid && handleSendCode()}
              placeholder={t('entry.signIn.emailPlaceholder')}
              icon="mail"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="done"
              autoFocus
              error={emailError}
              testID="sign-in-email-input"
            />
            <Button
              label={t('entry.signIn.sendCode')}
              onPress={handleSendCode}
              isDisabled={!isEmailValid || isBusy}
              isLoading={sendCode.isPending}
              testID="sign-in-send-code"
            />
          </View>
        )}
        {stage === 'code' && (
          <View style={styles.form}>
            <StyledText variant="body" secondary>
              {t('entry.signIn.codeSent', { email: email.trim() })}
            </StyledText>
            <Animated.View style={shakeStyle}>
              <TextInputField
                value={code}
                onChangeText={handleCodeChange}
                placeholder={t('entry.signIn.codePlaceholder')}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={EMAIL_CODE_LENGTH}
                autoFocus
                error={codeError}
                testID="sign-in-code-input"
              />
            </Animated.View>
            <View ref={codeActionsRef} style={styles.codeActions}>
              <Button
                label={
                  resendSeconds > 0
                    ? t('entry.signIn.resendIn', { seconds: resendSeconds })
                    : t('entry.signIn.resend')
                }
                variant="ghost"
                size="md"
                onPress={handleResend}
                isDisabled={resendSeconds > 0 || isBusy}
                testID="sign-in-resend"
              />
              <Button
                label={t('entry.signIn.changeEmail')}
                variant="ghost"
                size="md"
                onPress={handleChangeEmail}
                isDisabled={isBusy}
                testID="sign-in-change-email"
              />
            </View>
          </View>
        )}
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
