export type PropertyValue = string | number | boolean | readonly string[];

export type EventProperties = Readonly<Record<string, PropertyValue | undefined>>;

// One event as it waits in the queue: global properties already added, time of the event kept.
export interface QueuedEvent {
  name: string;
  properties: EventProperties;
  occurredAt: number;
}

// The SDK behind the service. A rejected `logEvent` leaves the event at the head of the queue.
export interface AnalyticsProvider {
  logEvent: (event: QueuedEvent) => void | Promise<void>;
}

// Set by the stores that own them: cooking session, auth, network.
export interface AnalyticsContext {
  cookingSessionId?: string;
  isGuest: boolean;
  isOnline?: boolean;
}
