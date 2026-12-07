import { FunctionsFetchError } from '@supabase/supabase-js';

import type { ReportReason, ReportTarget } from '~/domain/moderation/reports';
import { getConfig } from '~/shared/config/environment';

import { getSupabase } from './client';
import { mockBlock } from './people';

// Moderation on the server (plan 4.1): the AI check of a public recipe, I6 reports and blocking.
// Without a project (the development build with mocks) reports and blocks succeed after a short
// wait, and the check does nothing.

export type ModerationFailure = 'offline' | 'failed';

export class ModerationError extends Error {
  readonly code: ModerationFailure;

  constructor(code: ModerationFailure) {
    super(`Moderation request failed: ${code}`);
    this.name = 'ModerationError';
    this.code = code;
  }
}

const MOCK_DELAY_MS = 500;
const isMock = (): boolean => !getSupabase() && getConfig().appEnv === 'development';
const mockDelay = () => new Promise(resolve => setTimeout(resolve, MOCK_DELAY_MS));

// A request that did not reach the server is `offline`; anything else the server said is `failed`.
const failureFrom = (error: { message?: string } | Error): ModerationError =>
  error instanceof FunctionsFetchError || /fetch|network/i.test(error.message ?? '')
    ? new ModerationError('offline')
    : new ModerationError('failed');

// Asks the `moderation` function to check a public recipe that is now on the server. Nothing waits
// for the answer: an unchecked recipe stays visible to its author only.
export const requestModeration = async (recipeId: string): Promise<void> => {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase.functions.invoke('moderation', { body: { recipeId } });
  if (error) throw failureFrom(error);
};

// I6 «Надіслати». A recipe's author is found by the server; for other kinds the app names them.
export const submitReport = async (
  target: ReportTarget,
  reason: ReportReason,
  comment: string,
): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    return;
  }
  const supabase = getSupabase();
  if (!supabase) throw new ModerationError('failed');
  const { error } = await supabase.rpc('submit_report', {
    kind: target.kind,
    target: target.id,
    target_user: target.userId ?? null,
    report_reason: reason,
    report_comment: comment.trim(),
  });
  if (error) throw failureFrom(error);
};

// I2 / I6 «Заблокувати». Blocking twice is not an error.
export const blockUser = async (blockerId: string, blockedId: string): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    mockBlock(blockedId);
    return;
  }
  const supabase = getSupabase();
  if (!supabase) throw new ModerationError('failed');
  const { error } = await supabase
    .from('blocks')
    .upsert(
      { blocker_id: blockerId, blocked_id: blockedId },
      { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true },
    );
  if (error) throw failureFrom(error);
};
