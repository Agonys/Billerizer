import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq } from 'drizzle-orm';
import { CategoriesService } from '../categories/categories.service.js';
import type { Database } from '../database/database.js';
import { recurringPayments } from '../database/schema/recurring-payment.js';
import {
  CreateRecurringPaymentDto,
  RecurringPaymentResponse,
  UpdateRecurringPaymentDto,
} from './recurring-payment.dto.js';

const columns = {
  id: recurringPayments.id,
  name: recurringPayments.name,
  categoryId: recurringPayments.categoryId,
  currency: recurringPayments.currency,
  expectedAmount: recurringPayments.expectedAmount,
  dayOfMonth: recurringPayments.dayOfMonth,
  isActive: recurringPayments.isActive,
  createdAt: recurringPayments.createdAt,
};

const owned = (userId: string, id: string) =>
  and(eq(recurringPayments.id, id), eq(recurringPayments.userId, userId));

@Injectable()
export class RecurringPaymentsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly categories: CategoriesService,
  ) {}

  findAll(userId: string): Promise<RecurringPaymentResponse[]> {
    return this.db
      .select(columns)
      .from(recurringPayments)
      .where(eq(recurringPayments.userId, userId))
      .orderBy(
        asc(recurringPayments.dayOfMonth),
        asc(recurringPayments.name),
        asc(recurringPayments.id),
      );
  }

  async findOne(userId: string, id: string): Promise<RecurringPaymentResponse> {
    const [payment] = await this.db
      .select(columns)
      .from(recurringPayments)
      .where(owned(userId, id));
    return this.assertFound(payment);
  }

  async create(
    userId: string,
    dto: CreateRecurringPaymentDto,
  ): Promise<RecurringPaymentResponse> {
    await this.categories.assertOwned(userId, dto.categoryId);

    const [payment] = await this.db
      .insert(recurringPayments)
      .values({
        userId,
        name: dto.name,
        categoryId: dto.categoryId,
        currency: dto.currency,
        expectedAmount: dto.expectedAmount,
        dayOfMonth: dto.dayOfMonth,
      })
      .returning(columns);
    return payment;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateRecurringPaymentDto,
  ): Promise<RecurringPaymentResponse> {
    const changes = {
      name: dto.name,
      categoryId: dto.categoryId,
      currency: dto.currency,
      expectedAmount: dto.expectedAmount,
      dayOfMonth: dto.dayOfMonth,
      isActive: dto.isActive,
    };
    if (Object.values(changes).every((value) => value === undefined)) {
      throw new BadRequestException('Nothing to update');
    }
    if (dto.categoryId !== undefined) {
      await this.categories.assertOwned(userId, dto.categoryId);
    }

    const [payment] = await this.db
      .update(recurringPayments)
      .set(changes)
      .where(owned(userId, id))
      .returning(columns);
    return this.assertFound(payment);
  }

  async remove(userId: string, id: string): Promise<void> {
    const [payment] = await this.db
      .delete(recurringPayments)
      .where(owned(userId, id))
      .returning(columns);
    this.assertFound(payment);
  }

  private assertFound(
    payment: RecurringPaymentResponse | undefined,
  ): RecurringPaymentResponse {
    if (!payment) throw new NotFoundException('Recurring payment not found');
    return payment;
  }
}
