import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import { reportError } from '~/shared/services/crashReporting';

// The screen stays on while F1–F7 are open (F-cooking.md), unless I5 switches it off.
const TAG = 'cooking';

export const keepScreenOn = () => {
  activateKeepAwakeAsync(TAG).catch(error => reportError(error, 'keepAwake.on'));
};

export const releaseScreen = () => {
  deactivateKeepAwake(TAG).catch(error => reportError(error, 'keepAwake.off'));
};
