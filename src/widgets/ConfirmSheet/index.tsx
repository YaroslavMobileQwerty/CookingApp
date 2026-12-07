import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ConfirmSheetProps } from './types';

// A destructive confirmation (forms-sheets-icons.mdc): the title names what is lost, the
// destructive action is the danger button, the safe one is below it.
export const ConfirmSheet = ({
  code,
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onDismiss,
  testID,
}: ConfirmSheetProps) => (
  <BottomSheet code={code} isOpen={isOpen} onDismiss={onDismiss}>
    <View style={styles.content} testID={testID}>
      <StyledText variant="titleMd" accessibilityRole="header">
        {title}
      </StyledText>
      {message && <StyledText variant="body">{message}</StyledText>}
      <View style={styles.actions}>
        <Button
          label={confirmLabel}
          variant="danger"
          onPress={onConfirm}
          testID={testID ? `${testID}-confirm` : undefined}
        />
        <Button
          label={cancelLabel}
          variant="ghost"
          onPress={onDismiss}
          testID={testID ? `${testID}-cancel` : undefined}
        />
      </View>
    </View>
  </BottomSheet>
);
