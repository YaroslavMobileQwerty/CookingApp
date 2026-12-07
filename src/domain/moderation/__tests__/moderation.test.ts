import {
  mockModerate,
  moderationAnswerSchema,
  moderationTexts,
  verdictStatus,
} from '~/domain/moderation/check';
import { canSubmitReport, isServerId, REPORT_COMMENT_MAX } from '~/domain/moderation/reports';

describe('canSubmitReport', () => {
  it('I6 · «Надіслати» waits for a reason', () => {
    expect(canSubmitReport(null, '')).toBe(false);
    expect(canSubmitReport('spam', '')).toBe(true);
  });

  it('I6 · «інше» needs a comment, and a comment stays within 500 characters', () => {
    expect(canSubmitReport('other', '   ')).toBe(false);
    expect(canSubmitReport('other', 'copied')).toBe(true);
    expect(canSubmitReport('spam', 'a'.repeat(REPORT_COMMENT_MAX + 1))).toBe(false);
  });
});

describe('isServerId', () => {
  it('I6 · only server ids can be reported or blocked', () => {
    expect(isServerId('7d0c6c1e-4d55-4c43-9a4b-5d9a1f0e2b11')).toBe(true);
    expect(isServerId('ref-spinach-omelette')).toBe(false);
    expect(isServerId('reference')).toBe(false);
    expect(isServerId('local')).toBe(false);
    expect(isServerId(undefined)).toBe(false);
  });
});

describe('moderation check', () => {
  it('keeps each text once, without empties', () => {
    expect(moderationTexts(['Борщ', ' ', null, 'Борщ', 'Зварити буряк'])).toEqual([
      'Борщ',
      'Зварити буряк',
    ]);
  });

  it('maps a verdict to the status the recipe gets', () => {
    expect(verdictStatus({ verdict: 'approve', flags: [] })).toBe('approved');
    expect(verdictStatus({ verdict: 'reject', flags: ['spam'] })).toBe('rejected');
  });

  it('the stand-in passes everything with a valid answer', () => {
    const answer = mockModerate({ texts: ['Борщ'] });
    expect(moderationAnswerSchema.parse(answer)).toEqual({ verdict: 'approve', flags: [] });
  });
});
