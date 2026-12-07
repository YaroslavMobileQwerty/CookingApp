import type { StepState, StepStatus } from './types';

// Derived timer values: everything comes from `endsAt` and `now`.

export const isRinging = (state: StepState, now: number): boolean =>
  state.status === 'running' && state.endsAt !== undefined && state.endsAt <= now;

export const stepStatus = (state: StepState, now: number): StepStatus =>
  isRinging(state, now) ? 'ringing' : state.status;

// Whole seconds left, rounded up so a timer shows 0:01 until it actually ends.
export const remainingSec = (state: StepState, now: number): number => {
  if (state.endsAt === undefined) return 0;
  return Math.max(0, Math.ceil((state.endsAt - now) / 1000));
};

// Seconds past `endsAt` while ringing: the «+0:42» under a ringing timer.
export const overdueSec = (state: StepState, now: number): number => {
  if (state.endsAt === undefined || state.status !== 'running') return 0;
  return Math.max(0, Math.floor((now - state.endsAt) / 1000));
};

// 0 at the start, 1 at `endsAt`.
export const progress = (state: StepState, now: number): number => {
  if (state.startedAt === undefined || state.endsAt === undefined) return 0;
  if (state.status === 'done') return 1;
  const total = state.endsAt - state.startedAt;
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0, (now - state.startedAt) / total));
};

// «02:10», «1:05:00».
export const formatClock = (totalSec: number): string => {
  const sec = Math.max(0, Math.round(totalSec));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
};

// F4 · overdue under the call: «+0:42», «+12:05», «+1:02:00» (without the sign; copy adds it).
export const formatOverdue = (totalSec: number): string => {
  const sec = Math.max(0, Math.round(totalSec));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(sec % 60)}` : `${minutes}:${pad(sec % 60)}`;
};
