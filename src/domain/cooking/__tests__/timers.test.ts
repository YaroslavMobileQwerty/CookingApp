import {
  formatClock,
  formatOverdue,
  overdueSec,
  progress,
  remainingSec,
  stepStatus,
} from '~/domain/cooking/timers';
import type { StepState } from '~/domain/cooking/types';

const running: StepState = { recipeId: 'r', status: 'running', startedAt: 0, endsAt: 60_000 };

describe('timers', () => {
  it('before endsAt: counts down, rounding up', () => {
    expect(stepStatus(running, 30_500)).toBe('running');
    expect(remainingSec(running, 30_500)).toBe(30);
    expect(remainingSec(running, 59_001)).toBe(1);
    expect(progress(running, 30_000)).toBe(0.5);
    expect(overdueSec(running, 30_000)).toBe(0);
  });

  it('at endsAt: rings with nothing left', () => {
    expect(stepStatus(running, 60_000)).toBe('ringing');
    expect(remainingSec(running, 60_000)).toBe(0);
    expect(progress(running, 60_000)).toBe(1);
  });

  it('after endsAt: counts the overdue time', () => {
    expect(overdueSec(running, 102_400)).toBe(42);
    expect(progress(running, 200_000)).toBe(1);
  });

  it('a done timer is never ringing or overdue', () => {
    const done: StepState = { ...running, status: 'done' };
    expect(stepStatus(done, 100_000)).toBe('done');
    expect(overdueSec(done, 100_000)).toBe(0);
    expect(progress(done, 10_000)).toBe(1);
  });

  it('formats a clock', () => {
    expect(formatClock(130)).toBe('02:10');
    expect(formatClock(3900)).toBe('1:05:00');
    expect(formatClock(-4)).toBe('00:00');
  });

  it('formatOverdue: minutes without a leading zero', () => {
    expect(formatOverdue(42)).toBe('0:42');
    expect(formatOverdue(725)).toBe('12:05');
    expect(formatOverdue(3720)).toBe('1:02:00');
  });
});
