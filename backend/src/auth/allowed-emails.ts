// Who may use the app: the addresses in ALLOWED_EMAILS.

/** The code of a sign-in refused because of the list. */
export const EMAIL_NOT_ALLOWED = 'email_not_allowed';

const EMAIL_SHAPE = /^[^\s@;]+@[^\s@;]+$/;

/** Reads a comma-separated list. An empty or malformed one is an error. */
export function parseAllowedEmails(value: string): ReadonlySet<string> {
  const emails = value
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (emails.length === 0) {
    throw new Error('ALLOWED_EMAILS lists no email address');
  }
  const invalid = emails.find((email) => !EMAIL_SHAPE.test(email));
  if (invalid) {
    throw new Error(`ALLOWED_EMAILS has an invalid address: ${invalid}`);
  }
  return new Set(emails);
}

export function isAllowed(
  user: { email?: string; emailVerified?: boolean },
  allowedEmails: ReadonlySet<string>,
): boolean {
  return (
    user.emailVerified === true &&
    user.email !== undefined &&
    allowedEmails.has(user.email.toLowerCase())
  );
}
