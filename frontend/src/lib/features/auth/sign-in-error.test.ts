import { describe, expect, it } from 'vitest';
import { signInErrorMessage } from './sign-in-error.ts';

describe('signInErrorMessage', () => {
  it('says nothing without an error', () => {
    expect(signInErrorMessage(null)).toBeNull();
  });

  it('explains each code of the backend', () => {
    expect(signInErrorMessage('email_not_allowed')).toContain('may not use the app');
    expect(signInErrorMessage('cancelled')).toContain('cancelled');
    expect(signInErrorMessage('sign_in_failed')).toContain('try again');
  });

  it('never shows an unknown code', () => {
    expect(signInErrorMessage('toString')).toBe(signInErrorMessage('sign_in_failed'));
  });
});
