import { Platform } from 'react-native';

import { getConfig } from '~/shared/config/environment';
import i18n from '~/shared/i18n';
import { reportError } from '~/shared/services/crashReporting';
import { storage } from '~/shared/services/storage';

import { consoleProvider } from './consoleProvider';
import { firebaseProvider } from './firebaseProvider';
import type { AnalyticsEventName, AnalyticsEvents } from './events';
import { loadQueue, MAX_QUEUED_EVENTS, saveQueue } from './queue';
import type { AnalyticsContext, AnalyticsProvider, EventProperties, QueuedEvent } from './types';

export type { AnalyticsEventName, AnalyticsEvents } from './events';
export type { AnalyticsProvider, QueuedEvent } from './types';

const ANON_ID_KEY = 'analytics.anonId';
// `source` of the first screen after the app starts: it was reached from no screen
// (docs/06-interactions/README.md, «Відкриття екрана»).
export const LAUNCH_SOURCE = 'launch';

type PropertiesArg<Name extends AnalyticsEventName> =
  AnalyticsEvents[Name] extends Record<string, never> ? [] : [AnalyticsEvents[Name]];

// A development build prints events; release builds (preview, production) send them to Firebase.
let provider: AnalyticsProvider | null = __DEV__ ? consoleProvider : firebaseProvider;
let queue: QueuedEvent[] | null = null;
let isFlushing = false;
let context: AnalyticsContext = { isGuest: true };
let routeScreen: string | undefined;
const sheetScreens: string[] = [];

const getQueue = (): QueuedEvent[] => {
  queue ??= loadQueue();
  return queue;
};

const randomHex = (length: number) =>
  Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16)).join('');

// Identifies this installation, not a person. Created on the first event and kept for good.
const getAnonId = (): string => {
  const stored = storage.getString(ANON_ID_KEY);
  if (stored) return stored;
  // A version 4 UUID: version digit 4, variant digit 8–b.
  const variant = '89ab'[Math.floor(Math.random() * 4)];
  const created = `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${variant}${randomHex(3)}-${randomHex(12)}`;
  storage.set(ANON_ID_KEY, created);
  return created;
};

const currentScreen = (): string | undefined => sheetScreens.at(-1) ?? routeScreen;

const globalProperties = (): EventProperties => ({
  screen: currentScreen(),
  anon_id: getAnonId(),
  is_guest: context.isGuest,
  cooking_session_id: context.cookingSessionId,
  is_online: context.isOnline,
  app_version: getConfig().appVersion,
  platform: Platform.OS === 'ios' ? 'ios' : 'android',
  locale: i18n.language,
});

// Hands queued events to the provider in order. A failure keeps the event at the head of the
// queue; the next event or `flushAnalytics()` tries again.
const flush = async (): Promise<void> => {
  if (isFlushing || !provider) return;
  isFlushing = true;
  try {
    const events = getQueue();
    for (let next = events[0]; next && provider; next = events[0]) {
      await provider.logEvent(next);
      // A full queue may have dropped its oldest events while this one was being sent.
      const sentIndex = events.indexOf(next);
      if (sentIndex !== -1) events.splice(sentIndex, 1);
      saveQueue(events);
    }
  } catch (error) {
    reportError(error, 'analytics.flush');
  } finally {
    isFlushing = false;
  }
};

export const flushAnalytics = (): void => {
  void flush();
};

// The only way to send an event. Never awaited, never throws: the event is queued with its own
// time and sent when the provider can take it.
export const track = <Name extends AnalyticsEventName>(
  name: Name,
  ...args: PropertiesArg<Name>
): void => {
  try {
    const [properties] = args;
    const events = getQueue();
    events.push({
      name,
      properties: { ...globalProperties(), ...properties },
      occurredAt: Date.now(),
    });
    events.splice(0, Math.max(0, events.length - MAX_QUEUED_EVENTS));
    saveQueue(events);
    void flush();
  } catch (error) {
    reportError(error, `analytics.track ${name}`);
  }
};

export const setAnalyticsProvider = (next: AnalyticsProvider | null): void => {
  provider = next;
  void flush();
};

export const setAnalyticsContext = (next: Partial<AnalyticsContext>): void => {
  context = { ...context, ...next };
};

// Called by the navigation listener in src/app/_layout.tsx with the route's screen code.
export const trackScreenView = (screen: string): void => {
  const source = routeScreen ?? LAUNCH_SOURCE;
  routeScreen = screen;
  track('screen_viewed', { screen, source });
};

// Called by BottomSheet. While a sheet is open its code is the global `screen`.
export const trackSheetOpened = (sheet: string): void => {
  const source = currentScreen() ?? LAUNCH_SOURCE;
  sheetScreens.push(sheet);
  track('screen_viewed', { screen: sheet, source });
};

export const trackSheetClosed = (sheet: string): void => {
  const index = sheetScreens.lastIndexOf(sheet);
  if (index !== -1) sheetScreens.splice(index, 1);
};
