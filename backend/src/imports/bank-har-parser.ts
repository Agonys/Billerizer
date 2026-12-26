import type { Har } from './har.js';

export interface ParsedTransaction {
  /** The bank's id of the operation, if it has one. */
  bankId?: string;
  /** The bank account the operation belongs to, if the file says. */
  bankAccount?: string;
  bookedOn: string;
  /** Signed decimal string, negative is money out. */
  amount: string;
  currency: string;
  title: string;
  description: string | null;
}

export interface ParsedStatement {
  /** Each operation once, however often the file repeats it. */
  transactions: ParsedTransaction[];
  /** Operations left out, such as ones that are not booked yet. */
  skippedCount: number;
}

export interface BankHarParser {
  /** Stored with every import: never change it. */
  readonly schemaName: string;
  canParse(har: Har): boolean;
  parse(har: Har): ParsedStatement;
}

export const BANK_HAR_PARSERS = Symbol('BANK_HAR_PARSERS');
