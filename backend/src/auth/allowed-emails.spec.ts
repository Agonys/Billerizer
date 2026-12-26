import { isAllowed, parseAllowedEmails } from './allowed-emails.js';

describe('parseAllowedEmails', () => {
  it('ignores case, spaces and empty entries', () => {
    expect([
      ...parseAllowedEmails(' Ada@Example.com , grace@example.com,, '),
    ]).toEqual(['ada@example.com', 'grace@example.com']);
  });

  it('refuses a list without an address', () => {
    for (const value of ['', '  ', ' , ']) {
      expect(() => parseAllowedEmails(value)).toThrow('lists no email');
    }
  });

  it('refuses a list separated by something other than commas', () => {
    for (const value of [
      'ada@example.com grace@example.com',
      'ada@example.com;grace@example.com',
      'ada',
    ]) {
      expect(() => parseAllowedEmails(value)).toThrow('invalid address');
    }
  });
});

describe('isAllowed', () => {
  const allowed = parseAllowedEmails('ada@example.com');

  it('needs a listed and verified email', () => {
    const ada = { email: 'ADA@example.com', emailVerified: true };

    expect(isAllowed(ada, allowed)).toBe(true);
    expect(isAllowed({ ...ada, emailVerified: false }, allowed)).toBe(false);
    expect(isAllowed({ ...ada, email: 'eve@example.com' }, allowed)).toBe(
      false,
    );
  });
});
