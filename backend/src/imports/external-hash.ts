import { createHash } from 'node:crypto';
import type { ParsedTransaction } from './bank-har-parser.js';

/**
 * What makes two imports of one operation equal, one hash per transaction.
 * Without a bank id, repeats are counted: the second of two identical purchases
 * on a day gets its own hash, and gets the same one from any other file.
 */
export function externalHashes(
  schemaName: string,
  transactions: ParsedTransaction[],
): string[] {
  const seen = new Map<string, number>();

  return transactions.map(({ bankId, bookedOn, amount, title }) => {
    if (bankId) return sha256([schemaName, bankId]);

    const key = JSON.stringify([schemaName, bookedOn, amount, title]);
    const repeat = (seen.get(key) ?? 0) + 1;
    seen.set(key, repeat);
    return sha256([key, repeat]);
  });
}

// Hashed also because a bank id can contain the account number.
function sha256(parts: unknown[]): string {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}
