import { readFileSync } from 'node:fs';
import { BadRequestException } from '@nestjs/common';
import { Har } from '../har.js';
import { readJson } from '../read-json.js';
import { AliorHarParser } from './alior-har.parser.js';

const fixture = readFileSync('test/fixtures/alior-export.json', 'utf8');
const parser = new AliorHarParser();
const read = (json: string) => readJson(Har, json, 'Not a HAR file');

/** The fixture with its history responses replaced by one. */
function harWith(content: object, url?: string): Har {
  return read(
    JSON.stringify({
      log: {
        entries: [
          {
            request: {
              method: 'POST',
              url:
                url ?? 'https://system.aliorbank.pl/ib/api/transactions/fetch',
            },
            response: { content },
          },
        ],
      },
    }),
  );
}

const operation = {
  id: '1',
  transactionDate: '2026-03-10',
  transactionName: 'Shop',
  transactionDescription: 'card',
  transactionStatus: 'BOOKED',
  amountCurrency: { value: '1.00', currency: 'PLN', directionSign: '-' },
};
const page = (fields: object) =>
  JSON.stringify({ transactions: [{ ...operation, ...fields }] });

describe('AliorHarParser', () => {
  it('recognises its own exports only', () => {
    expect(parser.canParse(read(fixture))).toBe(true);
    expect(
      parser.canParse(harWith({}, 'https://example.com/ib/api/other')),
    ).toBe(false);
  });

  it('reads booked operations once, among unrelated requests', () => {
    const { transactions, skippedCount } = parser.parse(read(fixture));

    expect(skippedCount).toBe(1);
    expect(
      transactions.map(({ bookedOn, amount, title }) => [
        bookedOn,
        amount,
        title,
      ]),
    ).toEqual([
      ['2026-03-20', '5000.00', 'Example Employer'],
      ['2026-03-18', '-12.50', 'Sample Cafe, Testville'],
      ['2026-03-18', '-12.50', 'Sample Cafe, Testville'],
      // In the account's currency, not the 10.00 USD of the purchase.
      ['2026-03-15', '-41.00', 'Imaginary Store'],
      ['2026-02-01', '-1500.00', 'Invented Landlord'],
    ]);
    expect(transactions[0]).toMatchObject({
      currency: 'PLN',
      description: 'przelew krajowy',
      bankAccount: '0'.repeat(26),
    });
  });

  it('reads a base64 body and shortens long titles', () => {
    const text = page({ transactionName: '😀'.repeat(201) });
    const { transactions } = parser.parse(
      harWith({
        text: Buffer.from(text).toString('base64'),
        encoding: 'base64',
      }),
    );

    expect(transactions[0].title).toBe('😀'.repeat(200));
  });

  it.each([
    ['not JSON', 'SECRET{'],
    ['no list', '{"transactions":"SECRET"}'],
    ['an impossible date', page({ transactionDate: '2026-02-30' })],
    [
      'a number as amount',
      page({ amountCurrency: { value: 1, currency: 'PLN' } }),
    ],
  ])('refuses %s without quoting it', (_, text) => {
    expect(() => parser.parse(harWith({ text }))).toThrow(BadRequestException);
    expect(() => parser.parse(harWith({ text }))).not.toThrow(/SECRET/);
  });

  it('asks for an export with content', () => {
    expect(() => parser.parse(harWith({}))).toThrow(/with content/);
  });
});
