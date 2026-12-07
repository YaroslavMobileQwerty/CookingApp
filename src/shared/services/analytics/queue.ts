import { reportError } from '~/shared/services/crashReporting';
import { storage } from '~/shared/services/storage';

import type { EventProperties, QueuedEvent } from './types';

const QUEUE_KEY = 'analytics.queue';

// Events wait here until the provider takes them, across restarts. A very long stretch without a
// provider keeps the newest events.
export const MAX_QUEUED_EVENTS = 1000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toQueuedEvent = (value: unknown): QueuedEvent | null => {
  if (!isRecord(value)) return null;
  const { name, properties, occurredAt } = value;
  if (typeof name !== 'string' || typeof occurredAt !== 'number' || !isRecord(properties)) {
    return null;
  }
  // Written by saveQueue from EventProperties only.
  return { name, properties: properties as EventProperties, occurredAt };
};

export const loadQueue = (): QueuedEvent[] => {
  const raw = storage.getString(QUEUE_KEY);
  if (raw === undefined) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(toQueuedEvent).filter(event => event !== null);
  } catch (error) {
    reportError(error, 'analytics.loadQueue');
    storage.remove(QUEUE_KEY);
    return [];
  }
};

export const saveQueue = (events: readonly QueuedEvent[]): void => {
  storage.set(QUEUE_KEY, JSON.stringify(events));
};
