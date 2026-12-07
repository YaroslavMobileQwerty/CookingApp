import { PRIMER_REPEAT_MS, shouldShowPrimer } from '~/domain/notifications/primer';

const NOW = 1_800_000_000_000;

describe('shouldShowPrimer', () => {
  it('is shown the first time while notifications are not allowed', () => {
    expect(shouldShowPrimer({ permission: 'undetermined', lastShownAt: null, now: NOW })).toBe(
      true,
    );
    expect(shouldShowPrimer({ permission: 'denied', lastShownAt: null, now: NOW })).toBe(true);
  });

  it('is never shown once notifications are allowed', () => {
    expect(shouldShowPrimer({ permission: 'granted', lastShownAt: null, now: NOW })).toBe(false);
  });

  it('comes back no sooner than 7 days later', () => {
    const lastShownAt = NOW - PRIMER_REPEAT_MS;

    expect(shouldShowPrimer({ permission: 'denied', lastShownAt: lastShownAt + 1, now: NOW })).toBe(
      false,
    );
    expect(shouldShowPrimer({ permission: 'denied', lastShownAt, now: NOW })).toBe(true);
  });

  it('A5 · before a first timer it is shown only if it was never shown', () => {
    expect(
      shouldShowPrimer({ permission: 'undetermined', lastShownAt: null, now: NOW, isTimer: true }),
    ).toBe(true);
    expect(
      shouldShowPrimer({
        permission: 'denied',
        lastShownAt: NOW - PRIMER_REPEAT_MS * 2,
        now: NOW,
        isTimer: true,
      }),
    ).toBe(false);
  });
});
