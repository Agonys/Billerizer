import { IsIn, IsOptional, IsString } from 'class-validator';
import { IsOmittable, IsTrimmedString } from '../common/validation.js';
import {
  CATEGORY_COLORS,
  type CategoryColor,
} from '../database/schema/category.js';

export class CreateCategoryDto {
  @IsTrimmedString(1, 50)
  name: string;

  @IsIn(CATEGORY_COLORS)
  color: CategoryColor;
}

export class UpdateCategoryDto {
  @IsOmittable()
  @IsTrimmedString(1, 50)
  name?: string;

  @IsOmittable()
  @IsIn(CATEGORY_COLORS)
  color?: CategoryColor;
}

export class ListCategoriesQuery {
  @IsOptional()
  @IsString()
  search?: string;
}

export class CategoryResponse {
  id: string;
  name: string;
  color: CategoryColor;
  createdAt: Date;
}
