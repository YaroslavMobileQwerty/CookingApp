import type { AnalyticsProvider } from './types';

// Development builds print events instead of sending them.
export const consoleProvider: AnalyticsProvider = {
  logEvent: ({ name, properties }) => {
    // eslint-disable-next-line no-console -- the development sink is the console itself
    console.log(`[analytics] ${name}`, properties);
  },
};
