// The API's rule, repeated to say what is wrong before sending.
export const MAX_DISPLAY_NAME_LENGTH = 40;

/** Why the API would refuse this name, or null. */
export function displayNameProblem(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter a name.';
  // Array.from counts an emoji as one character, as the API does.
  if (Array.from(trimmed).length > MAX_DISPLAY_NAME_LENGTH) {
    return `Use at most ${MAX_DISPLAY_NAME_LENGTH} characters.`;
  }

  return null;
}
