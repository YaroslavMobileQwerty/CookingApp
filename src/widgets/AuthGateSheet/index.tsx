import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { SignInForm } from '~/widgets/SignInForm';

import styles from './styles';
import type { AuthGateSheetProps } from './types';

// The sheet is the A4 form itself, so it reports itself as A4.
export const AUTH_GATE_SHEET = 'A4';

// A4 · Авторизація as a sheet (docs/06-interactions/A-entry.md and README.md, «Дії, для яких
// потрібен вхід»): a guest tried something public. No «Продовжити без акаунта» here.
export const AuthGateSheet = ({
  isOpen,
  reason,
  onSucceeded,
  onDismiss,
  onTrack,
}: AuthGateSheetProps) => (
  <BottomSheet code={AUTH_GATE_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
    <View style={styles.content}>
      <SignInForm title={reason} onSucceeded={onSucceeded} onTrack={onTrack} />
    </View>
  </BottomSheet>
);
