/** Builds a "contains" LIKE pattern that takes "%", "_" and "\" literally. */
export function containsPattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, '\\$&')}%`;
}
