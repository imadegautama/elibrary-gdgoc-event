import { z } from '@hono/zod-openapi';
import { PaginatedMetaSchema } from './common.schema';

export const CreateCategorySchema = z
  .object({
    name: z.string().min(1).max(255).openapi({ example: 'Fantasy' }),
    description: z.string().max(1000).optional().openapi({ example: 'Fantasy and magical fiction.' }),
  })
  .openapi('CreateCategory');

export const UpdateCategorySchema = z
  .object({
    name: z.string().min(1).max(255).optional().openapi({ example: 'Science Fiction' }),
    description: z.string().max(1000).optional().openapi({ example: 'Updated description.' }),
  })
  .openapi('UpdateCategory');

export const CategorySchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    description: z.string().nullable(),
    created_at: z.string(),
  })
  .openapi('Category');

export const CategoryListResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.array(CategorySchema),
    meta: PaginatedMetaSchema,
  })
  .openapi('CategoryListResponse');

export const CategoryResponseSchema = z
  .object({
    success: z.literal(true),
    data: CategorySchema,
  })
  .openapi('CategoryResponse');
