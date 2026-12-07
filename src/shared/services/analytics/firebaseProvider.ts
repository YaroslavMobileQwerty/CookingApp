import {
  getAnalytics,
  logEvent,
  setAnalyticsCollectionEnabled,
} from '@react-native-firebase/analytics';

import type { AnalyticsProvider, EventProperties, PropertyValue } from './types';

// Google Analytics takes strings and numbers only and cuts a string at 100 characters.
const MAX_VALUE_LENGTH = 100;

const toParam = (value: PropertyValue): string | number => {
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  const text = typeof value === 'string' ? value : value.join(',');
  return text.slice(0, MAX_VALUE_LENGTH);
};

// Properties as Firebase parameters: unset ones are left out.
export const toFirebaseParams = (properties: EventProperties): Record<string, string | number> =>
  Object.fromEntries(
    Object.entries(properties).flatMap(([key, value]) =>
      value === undefined ? [] : [[key, toParam(value)]],
    ),
  );

let isCollecting = false;

// Release builds (preview and production) send events to Firebase Analytics. Collection is off
// until the first event (firebase.json), so a development build never reaches the network.
export const firebaseProvider: AnalyticsProvider = {
  logEvent: async ({ name, properties }) => {
    const analytics = getAnalytics();
    if (!isCollecting) {
      await setAnalyticsCollectionEnabled(analytics, true);
      isCollecting = true;
    }
    logEvent(analytics, name as 'custom_event', toFirebaseParams(properties));
  },
};
