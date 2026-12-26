import type { ParsedTransaction } from './bank-har-parser.js';
import { externalHashes } from './external-hash.js';

const coffee: ParsedTransaction = {
  bookedOn: '2026-03-10',
  amount: '-9.00',
  currency: 'PLN',
  title: 'Coffee',
  description: null,
};

describe('externalHashes', () => {
  it('uses the bank id alone when there is one', () => {
    const [first, second] = externalHashes('bank', [
      { ...coffee, bankId: '1' },
      { ...coffee, bankId: '1', title: 'Renamed' },
    ]);

    expect(first).toBe(second);
  });

  it('counts repeats, so that real ones survive and overlaps match', () => {
    const one = externalHashes('bank', [coffee]);
    const two = externalHashes('bank', [coffee, coffee]);

    expect(two[0]).toBe(one[0]);
    expect(two[1]).not.toBe(two[0]);
  });

  it('tells banks apart', () => {
    expect(externalHashes('a', [coffee])).not.toEqual(
      externalHashes('b', [coffee]),
    );
  });
});
