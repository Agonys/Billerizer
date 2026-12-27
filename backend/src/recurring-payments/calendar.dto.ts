import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export const PAYMENT_STATUSES = ['paid', 'upcoming', 'overdue'] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export class CalendarQuery {
  /** As YYYY-MM. */
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: '$property must be a month as YYYY-MM',
  })
  month: string;
}

export class PaidByResponse {
  id: string;
  title: string;
  accountId: string;
  amount: string;
  bookedOn: string;
}

export class CalendarPaymentResponse {
  paymentId: string;
  name: string;
  categoryId: string | null;
  currency: string;
  expectedAmount: string;
  dueOn: string;
  /** Overdue once the due date is over and nothing paid it. */
  @ApiProperty({ enum: PAYMENT_STATUSES })
  status: PaymentStatus;
  /** What paid it, null unless paid. */
  @ApiProperty({ type: PaidByResponse, nullable: true })
  transaction: PaidByResponse | null;
}

/** Money out, so negative. */
export class CalendarTotalsResponse {
  currency: string;
  /** What the paying transactions came to. */
  paid: string;
  upcoming: string;
  overdue: string;
}

export class CalendarResponse {
  month: string;
  /** By due date. */
  payments: CalendarPaymentResponse[];
  /** One for each currency of `payments`: they are never added up together. */
  totals: CalendarTotalsResponse[];
}
