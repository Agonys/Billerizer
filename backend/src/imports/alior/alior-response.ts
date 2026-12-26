// What Alior Bank answers to its own transaction history page. Only the fields
// that the import reads are listed.
import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { IsCalendarDate } from '../../common/validation.js';

export class AliorAmount {
  /** Without a sign. */
  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  value: string;

  @Matches(/^[A-Z]{3}$/)
  currency: string;

  @IsIn(['+', '-'])
  directionSign: '+' | '-';
}

export class AliorTransaction {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsCalendarDate()
  transactionDate: string;

  /** The shop or the other party. */
  @IsString()
  transactionName: string;

  /** The kind of operation, such as a card payment. */
  @IsString()
  transactionDescription: string;

  @IsString()
  transactionStatus: string;

  /** In the account's currency, also for purchases abroad. */
  @IsObject()
  @ValidateNested()
  @Type(() => AliorAmount)
  amountCurrency: AliorAmount;
}

export class AliorHistoryPage {
  @IsArray()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => AliorTransaction)
  transactions: AliorTransaction[];
}
