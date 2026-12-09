import * as StoreReview from 'expo-store-review';

import { reportError } from '~/shared/services/crashReporting';

// The rating dialog of the App Store or Google Play (F7 · «Готово»). The system decides whether
// it appears and never tells whether the person rated. True when the request was made.
export const requestStoreReview = async (): Promise<boolean> => {
  try {
    if (!(await StoreReview.isAvailableAsync())) return false;
    await StoreReview.requestReview();
    return true;
  } catch (error) {
    reportError(error, 'storeReview.request');
    return false;
  }
};
