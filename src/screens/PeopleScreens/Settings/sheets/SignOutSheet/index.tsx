import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { SignOutSheetProps } from './types';

export const SIGN_OUT_SHEET = 'sheet_sign_out';

// I5 · «Вийти» asks first (docs/06-interactions/I-people.md): what leaves the device, then the
// danger action with the safe one under it.
export const SignOutSheet = ({ isOpen, isBusy, onConfirm, onDismiss }: SignOutSheetProps) => {
  const { t } = useTranslation();

  return (
    <BottomSheet code={SIGN_OUT_SHEET} isOpen={isOpen} onDismiss={onDismiss}>
      <View style={styles.content}>
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('settings.signOut.title')}
        </StyledText>
        <StyledText variant="body">{t('settings.signOut.body')}</StyledText>
        <View style={styles.actions}>
          <Button
            label={t('settings.signOut.confirm')}
            variant="danger"
            onPress={onConfirm}
            isLoading={isBusy}
            testID="sign-out-confirm"
          />
          <Button
            label={t('settings.signOut.cancel')}
            variant="ghost"
            onPress={onDismiss}
            isDisabled={isBusy}
            testID="sign-out-cancel"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
