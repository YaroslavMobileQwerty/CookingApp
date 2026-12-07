import { useEffect } from 'react';
import { View } from 'react-native';

import { useToastStore } from '~/shared/store/toast';
import { Toast } from '~/shared/ui/components/Toast';

import styles from './styles';

// How long a message without an action stays. Unconfirmed: the docs give a time only for a
// toast with an action (the same 3 s as «Збережено» in I5).
const TOAST_VISIBLE_MS = 3000;
// «A toast with an action stays 5 s» (forms-sheets-icons.mdc).
const TOAST_WITH_ACTION_VISIBLE_MS = 5000;

// The app-wide toast (`useToastStore`), such as J2 · «Потрібна мережа» or the editor's «Видалено»
// with «Скасувати».
export const AppToast = () => {
  const message = useToastStore(state => state.message);
  const action = useToastStore(state => state.action);
  const shownAt = useToastStore(state => state.shownAt);
  const hide = useToastStore(state => state.hide);

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(hide, action ? TOAST_WITH_ACTION_VISIBLE_MS : TOAST_VISIBLE_MS);
    return () => clearTimeout(timeout);
  }, [message, action, shownAt, hide]);

  if (!message) return null;

  const handleAction = () => {
    hide();
    action?.onPress();
  };

  return (
    <View style={styles.host} pointerEvents={action ? 'box-none' : 'none'}>
      <Toast
        message={message}
        actionLabel={action?.label}
        onAction={action ? handleAction : undefined}
        testID="app-toast"
      />
    </View>
  );
};
