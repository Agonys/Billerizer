import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { asc, eq, ilike } from 'drizzle-orm';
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

@Injectable()
export class CategoriesService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll(search?: string): Promise<CategoryResponse[]> {
    return this.db
      .select(columns)
      .from(categories)
      .where(
        search ? ilike(categories.name, containsPattern(search)) : undefined,
      )
      .orderBy(asc(categories.name));
  }

  async findOne(id: string): Promise<CategoryResponse> {
    const [category] = await this.db
      .select(columns)
      .from(categories)
      .where(eq(categories.id, id));
    return this.assertFound(category);
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponse> {
    const [category] = await this.db
      .insert(categories)
      .values(dto)
      .returning(columns);
    return category;
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryResponse> {
    if (dto.name === undefined && dto.color === undefined) {
      throw new BadRequestException('Nothing to update');
    }

    const [category] = await this.db
      .update(categories)
      .set({ name: dto.name, color: dto.color })
      .where(eq(categories.id, id))
      .returning(columns);
    return this.assertFound(category);
  }

  async remove(id: string): Promise<void> {
    const [category] = await this.db
      .delete(categories)
      .where(eq(categories.id, id))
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
