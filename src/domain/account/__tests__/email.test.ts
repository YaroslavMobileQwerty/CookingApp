import { isValidEmail, onlyDigits } from '~/domain/account/email';

describe('email', () => {
  it('accepts an address and rejects obvious typos', () => {
    expect(isValidEmail(' cook@example.com ')).toBe(true);
    expect(isValidEmail('cook@example')).toBe(false);
    expect(isValidEmail('cook.example.com')).toBe(false);
    expect(isValidEmail('co ok@example.com')).toBe(false);
  });

  it('keeps at most six digits of a typed or pasted code', () => {
    expect(onlyDigits('12 34-56 78')).toBe('123456');
    expect(onlyDigits('abc')).toBe('');
  });
});
