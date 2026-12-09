import * as Haptics from 'expo-haptics';
import { Vibration } from 'react-native';

import { reportError } from '~/shared/services/crashReporting';

// Haptic feedback and the phone's vibration with the alarm (F2, F4). I5 · «Вібрація» switches
// both off; the caller checks it. Nothing here throws.

// `selection`: the tick of a wheel passing a row, as the system timer's wheels click.
export type Feedback = 'selection' | 'light' | 'medium' | 'success';

export const feedback = (kind: Feedback) => {
  const run =
    kind === 'selection'
      ? Haptics.selectionAsync()
      : kind === 'success'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(
            kind === 'light'
              ? Haptics.ImpactFeedbackStyle.Light
              : Haptics.ImpactFeedbackStyle.Medium,
          );
  run.catch(error => reportError(error, 'haptics.feedback'));
};

// The alarm's vibration: a repeating pattern of the whole phone until acknowledged (or once).
const ALARM_PATTERN = [0, 600, 400, 600, 900];

let isVibrating = false;

export const startAlarmVibration = (repeat: boolean) => {
  if (isVibrating) return;
  isVibrating = true;
  Vibration.vibrate(ALARM_PATTERN, repeat);
};

export const stopAlarmVibration = () => {
  if (!isVibrating) return;
  isVibrating = false;
  Vibration.cancel();
};

// A reminder («помішай»): one short buzz.
export const reminderVibration = () => Vibration.vibrate(200);
