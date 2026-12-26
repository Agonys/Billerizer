import { BadRequestException, Injectable } from '@nestjs/common';
import type {
  BankHarParser,
  ParsedStatement,
  ParsedTransaction,
} from '../bank-har-parser.js';
import { responseText, type Har, type HarEntry } from '../har.js';
import { readJson } from '../read-json.js';
import { AliorHistoryPage, type AliorTransaction } from './alior-response.js';

const HISTORY_HOST = 'system.aliorbank.pl';
const HISTORY_PATH = '/ib/api/transactions/fetch';

const BOOKED = 'BOOKED';

// The id has the account number (26 digits) between underscores.
const ACCOUNT_IN_ID = /_(\d{26})_/;

const HAS_NON_ZERO_DIGIT = /[1-9]/;

@Injectable()
export class AliorHarParser implements BankHarParser {
  readonly schemaName = 'alior';

  canParse(har: Har): boolean {
    return har.log.entries.some(isHistoryCall);
  }

  parse(har: Har): ParsedStatement {
    const operations = this.readOperations(har);
    const booked = operations.filter(
      ({ transactionStatus, amountCurrency }) =>
        transactionStatus === BOOKED &&
        HAS_NON_ZERO_DIGIT.test(amountCurrency.value),
    );

    return {
      transactions: booked.map(toTransaction),
      skippedCount: operations.length - booked.length,
    };
  }

  /** All operations in the file. Pages can overlap, so each id is kept once. */
  private readOperations(har: Har): AliorTransaction[] {
    const bodies = har.log.entries
      .filter(isHistoryCall)
      .filter(({ response }) => (response.status ?? 200) === 200)
      .map(({ response }) => responseText(response.content))
      .filter(Boolean);
    if (!bodies.length) {
      throw new BadRequestException(
        'The file has no transaction history responses: export the HAR with content',
      );
    }

    const operations = new Map<string, AliorTransaction>();
    for (const body of bodies) {
      const page = readJson(
        AliorHistoryPage,
        body,
        'The transaction history is not in the expected Alior Bank format',
      );
      for (const operation of page.transactions) {
        operations.set(operation.id, operation);
      }
    }
    return [...operations.values()];
  }
}

function isHistoryCall({ request }: HarEntry): boolean {
  const url = URL.parse(request.url);
  return (
    request.method === 'POST' &&
    url?.hostname === HISTORY_HOST &&
    url.pathname === HISTORY_PATH
  );
}

function toTransaction(operation: AliorTransaction): ParsedTransaction {
  const { value, currency, directionSign } = operation.amountCurrency;
  const name = clean(operation.transactionName, 200);
  const kind = clean(operation.transactionDescription, 1000);

  return {
    bankId: operation.id,
    bankAccount: ACCOUNT_IN_ID.exec(operation.id)?.[1],
    bookedOn: operation.transactionDate,
    amount: directionSign === '-' ? `-${value}` : value,
    currency,
    title: name || clean(kind, 200) || 'Untitled',
    description: kind || null,
  };
}

/** Fits text into a column. Array.from counts characters like Postgres does. */
function clean(text: string, maxLength: number): string {
  // Postgres refuses the null character.
  const characters = Array.from(text.replaceAll('\0', '').trim());
  return characters.slice(0, maxLength).join('').trim();
}
