// A4 · «Поле пошти»: the format check run when the field loses focus. Something before and after
// one «@», and a dot in the domain; the code sent to the address is the real check.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (email: string): boolean => EMAIL_PATTERN.test(email.trim());

// A4 · «Поле коду»: six digits.
export const EMAIL_CODE_LENGTH = 6;

// A4 · «Надіслати ще раз» is available 60 s after a code was sent.
export const RESEND_DELAY_MS = 60_000;

export const onlyDigits = (text: string): string =>
  text.replace(/\D/g, '').slice(0, EMAIL_CODE_LENGTH);
