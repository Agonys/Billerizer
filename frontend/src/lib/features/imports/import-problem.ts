import { ApiError } from '#lib/shared/api/result.ts';

/** The API refuses bigger files. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

const TOO_LARGE =
  'The file is larger than 25 MB. Clear the Network tab, load only the account history, and save again.';

// The API's messages that need more words. The others are shown as they come.
const EXPLANATIONS = new Map([
  [
    'The file is not a HAR file',
    'This is not a HAR file. Choose the .har file saved from your bank.',
  ],
  [
    'The file has no transaction history of a supported bank',
    'No Alior Bank account history in this file. Open the Network tab before you open the history, then save again.',
  ],
  [
    'The file has no transaction history responses: export the HAR with content',
    'The file lists the bank’s requests but not its answers. Save the HAR again, with content.',
  ],
  [
    'The transaction history is not in the expected Alior Bank format',
    'The history in this file is not in the format Billerizer knows. Alior Bank may have changed it.',
  ],
  [
    'The file has no booked transactions',
    'The file has no booked transactions yet. Operations still waiting at the bank are left out.',
  ],
  [
    'The file mixes several bank accounts: export one account at a time',
    'The file holds several bank accounts. Save one account’s history at a time.',
  ],
  ['A referenced record does not exist', 'That account no longer exists. Reload the page.'],
]);

/** Why an import failed, in words for the person who chose the file. */
export function importProblem(error: unknown): string {
  // No answer, or a server error: the import may or may not have happened.
  if (!(error instanceof ApiError) || error.status >= 500) {
    return 'The import failed on the way to the server or in it. Check the history below, then try again: nothing is added twice.';
  }
  if (error.status === 413) return TOO_LARGE;
  // The API names the account's currency, but not the file's.
  if (error.message.includes('another currency')) {
    return `${error.message}. Choose an account in the currency of your bank account, or create one.`;
  }

  return EXPLANATIONS.get(error.message) ?? error.message;
}

/** Why this can't be sent, or null. */
export function selectionProblem(file: File | undefined, accountId: string): string | null {
  if (!file) return 'Choose a file.';
  if (file.size > MAX_FILE_BYTES) return TOO_LARGE;
  if (!accountId) return 'Choose the account to import into.';

  return null;
}
