import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ConfirmSheetProps } from './types';

// A question before a step that cannot be taken back: finish with timers running (F2, F6),
// cancel a timer (F3).
export const ConfirmSheet = ({
  code,
  isOpen,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onDismiss,
  testID,
}: ConfirmSheetProps) => (
  <BottomSheet code={code} isOpen={isOpen} onDismiss={onDismiss}>
    <View style={styles.content}>
      <StyledText variant="titleMd" accessibilityRole="header">
        {title}
      </StyledText>
      {body && <StyledText variant="body">{body}</StyledText>}
      <View style={styles.actions}>
        <Button
          label={confirmLabel}
          variant="danger"
          onPress={onConfirm}
          testID={testID && `${testID}-confirm`}
        />
        <Button
          label={cancelLabel}
          variant="ghost"
          onPress={onDismiss}
          testID={testID && `${testID}-cancel`}
        />
      </View>
    </View>
  </BottomSheet>
);
