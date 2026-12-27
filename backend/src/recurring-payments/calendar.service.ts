import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, inArray, isNull, lt, or } from 'drizzle-orm';
import { today } from '../common/today.js';
import type { Database } from '../database/database.js';
import { accounts } from '../database/schema/account.js';
import { recurringPayments } from '../database/schema/recurring-payment.js';
import { transactions } from '../database/schema/transaction.js';
import type { CalendarResponse } from './calendar.dto.js';
import {
  buildCalendar,
  type CalendarPayment,
  type CalendarTransaction,
} from './calendar.js';

@Injectable()
export class CalendarService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** Any of the user's accounts can pay a payment. */
  async month(userId: string, month: string): Promise<CalendarResponse> {
    const payments = await this.activePayments(userId);
    const paying = await this.expensesFor(userId, payments);
    return buildCalendar(month, today(), payments, paying);
  }

  private async activePayments(userId: string): Promise<CalendarPayment[]> {
    const rows = await this.db
      .select({
        id: recurringPayments.id,
        name: recurringPayments.name,
        categoryId: recurringPayments.categoryId,
        currency: recurringPayments.currency,
        expectedAmount: recurringPayments.expectedAmount,
        dayOfMonth: recurringPayments.dayOfMonth,
        createdAt: recurringPayments.createdAt,
      })
      .from(recurringPayments)
      .where(
        and(
          eq(recurringPayments.userId, userId),
          eq(recurringPayments.isActive, true),
        ),
      );

    return rows.map(({ createdAt, ...payment }) => ({
      ...payment,
      createdOn: today(createdAt),
    }));
  }

  /** The money out that could have paid one of the payments, of any date. */
  private async expensesFor(
    userId: string,
    payments: CalendarPayment[],
  ): Promise<CalendarTransaction[]> {
    if (payments.length === 0) return [];

    const categoryIds = payments.flatMap(({ categoryId }) => categoryId ?? []);
    const isAnyUncategorised = payments.some(
      ({ categoryId }) => categoryId === null,
    );

    return this.db
      .select({
        id: transactions.id,
        title: transactions.title,
        accountId: transactions.accountId,
        categoryId: transactions.categoryId,
        currency: accounts.currency,
        amount: transactions.amount,
        bookedOn: transactions.bookedOn,
      })
      .from(transactions)
      .innerJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(
        and(
          eq(transactions.userId, userId),
          lt(transactions.amount, '0'),
          or(
            inArray(transactions.categoryId, categoryIds),
            isAnyUncategorised ? isNull(transactions.categoryId) : undefined,
          ),
        ),
      );
  }
}
