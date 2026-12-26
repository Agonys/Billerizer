const FAILED = 'Signing in didn’t work. Please try again.';

// The codes the backend puts in /sign-in?error=, see backend/README.md.
const MESSAGES = new Map([
  ['email_not_allowed', 'This Google account may not use the app. Choose another one.'],
  ['cancelled', 'Signing in was cancelled.'],
  ['sign_in_failed', FAILED],
]);

/** Null without a code. An unknown code gets the general message, never its own text. */
export function signInErrorMessage(code: string | null): string | null {
  if (!code) return null;

  return MESSAGES.get(code) ?? FAILED;
}
