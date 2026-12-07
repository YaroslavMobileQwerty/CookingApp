import { z } from 'zod';

import {
  asPushLocale,
  notificationRecordSchema,
  type PushData,
  type PushPreference,
  preferenceOf,
  pushBody,
} from '~/domain/notifications/feed';

// The `push` edge function without Deno (plan 4.3). A database webhook on `notifications` inserts
// calls it with the new record; it sends one push per device of the recipient, in the device's
// language, when the recipient keeps that kind on in I5. `index.ts` wires the real dependencies.

export interface PushDevice {
  token: string;
  locale: string;
}

export interface PushMessage {
  to: string;
  body: string;
  data: PushData;
  sound: 'default';
}

export interface PushDeps {
  // The shared secret the webhook sends in `x-push-secret`; unset means not configured.
  secret: string | undefined;
  preferences: (userId: string) => Promise<Record<PushPreference, boolean> | null>;
  devices: (userId: string) => Promise<PushDevice[]>;
  actorName: (userId: string) => Promise<string | null>;
  send: (messages: PushMessage[]) => Promise<void>;
  logError: (message: string, error?: unknown) => void;
}

export type PushErrorCode = 'unauthorized' | 'bad_request' | 'unavailable';

export interface PushReply {
  status: number;
  body: { sent: number } | { error: PushErrorCode };
}

const STATUS: Record<PushErrorCode, number> = {
  unauthorized: 401,
  bad_request: 400,
  unavailable: 503,
};

const fail = (error: PushErrorCode): PushReply => ({ status: STATUS[error], body: { error } });

const webhookSchema = z.object({
  type: z.literal('INSERT'),
  table: z.literal('notifications'),
  record: notificationRecordSchema,
});

export const handlePushRequest = async (
  secretHeader: string | null,
  body: unknown,
  deps: PushDeps,
): Promise<PushReply> => {
  if (!deps.secret) return fail('unavailable');
  if (secretHeader !== deps.secret) return fail('unauthorized');
  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) return fail('bad_request');
  const record = parsed.data.record;

  try {
    const preferences = await deps.preferences(record.recipient_id);
    if (!preferences || !preferences[preferenceOf(record.kind)]) {
      return { status: 200, body: { sent: 0 } };
    }
    const devices = await deps.devices(record.recipient_id);
    if (devices.length === 0) return { status: 200, body: { sent: 0 } };
    const actor = record.actor_id ? await deps.actorName(record.actor_id) : null;
    const data: PushData = {
      notificationId: record.id,
      kind: record.kind,
      actorId: record.actor_id,
      recipeId: record.recipe_id,
      targetId: record.target_id,
    };
    const messages = devices.map(device => ({
      to: device.token,
      body: pushBody(record.kind, actor, asPushLocale(device.locale)),
      data,
      sound: 'default' as const,
    }));
    await deps.send(messages);
    return { status: 200, body: { sent: messages.length } };
  } catch (error) {
    deps.logError('push failed', error);
    return fail('unavailable');
  }
};
