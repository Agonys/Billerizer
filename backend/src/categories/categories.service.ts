import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, ilike } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { containsPattern } from '../common/search.js';
import { categories } from '../database/schema/category.js';
import {
  CategoryResponse,
  CreateCategoryDto,
  UpdateCategoryDto,
} from './category.dto.js';

const columns = {
  id: categories.id,
  name: categories.name,
  color: categories.color,
  createdAt: categories.createdAt,
};

const owned = (userId: string, id: string) =>
  and(eq(categories.id, id), eq(categories.userId, userId));

@Injectable()
export class CategoriesService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll(userId: string, search?: string): Promise<CategoryResponse[]> {
    return this.db
      .select(columns)
      .from(categories)
      .where(
        and(
          eq(categories.userId, userId),
          search ? ilike(categories.name, containsPattern(search)) : undefined,
        ),
      )
      .orderBy(asc(categories.name));
  }

  /** For ids that come in a request body: another user's counts as missing. */
  async assertOwned(userId: string, id: string): Promise<void> {
    if (!(await this.db.$count(categories, owned(userId, id)))) {
      throw new BadRequestException('A referenced record does not exist');
    }
  }

  async findOne(userId: string, id: string): Promise<CategoryResponse> {
    const [category] = await this.db
      .select(columns)
      .from(categories)
      .where(owned(userId, id));
    return this.assertFound(category);
  }

  async create(
    userId: string,
    dto: CreateCategoryDto,
  ): Promise<CategoryResponse> {
    const [category] = await this.db
      .insert(categories)
      .values({ userId, name: dto.name, color: dto.color })
      .returning(columns);
    return category;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponse> {
    if (dto.name === undefined && dto.color === undefined) {
      throw new BadRequestException('Nothing to update');
    }

    const [category] = await this.db
      .update(categories)
      .set({ name: dto.name, color: dto.color })
      .where(owned(userId, id))
      .returning(columns);
    return this.assertFound(category);
  }

  async remove(userId: string, id: string): Promise<void> {
    const [category] = await this.db
      .delete(categories)
      .where(owned(userId, id))
      .returning(columns);
    this.assertFound(category);
  }

  private assertFound(
    category: CategoryResponse | undefined,
  ): CategoryResponse {
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }
}
