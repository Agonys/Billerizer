import { IsOptional, IsUUID } from 'class-validator';
import { IsMoney } from '../common/validation.js';

/** The form fields next to the file. */
export class ImportDto {
  /** Required, except while you have no account. */
  @IsOptional()
  @IsUUID()
  accountId?: string;

  /**
   * Instead of `accountId` while you have no account: creates one that holds
   * this much today. Currency and start date come from the file.
   */
  @IsOptional()
  @IsMoney()
  currentBalance?: string;
}

export class ImportResponse {
  id: string;
  accountId: string;
  bankSchema: string;
  fileName: string;
  importedAt: Date;
  /** Transactions that the import added. */
  importedCount: number;
  /** Transactions that were there already. */
  duplicateCount: number;
  /** Operations left out: not booked, or of zero. */
  skippedCount: number;
}

export class ImportPageResponse {
  items: ImportResponse[];
  total: number;
  page: number;
  pageSize: number;
}
