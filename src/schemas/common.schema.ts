import { z } from '@hono/zod-openapi';

export const IdParamSchema = z
  .object({
    id: z
      .string()
      .pipe(z.coerce.number().int().positive())
      .openapi({ param: { name: 'id', in: 'path' }, example: '1' }),
  })
  .openapi('IdParam');

export const PaginationQuerySchema = z
  .object({
    page: z
      .string()
      .optional()
      .default('1')
      .pipe(z.coerce.number().int().positive())
      .openapi({ param: { name: 'page', in: 'query' }, example: '1' }),
    limit: z
      .string()
      .optional()
      .default('10')
      .pipe(z.coerce.number().int().min(1).max(100))
      .openapi({ param: { name: 'limit', in: 'query' }, example: '10' }),
  })
  .openapi('PaginationQuery');

export const ErrorResponseSchema = z
  .object({
    success: z.literal(false),
    error: z.string(),
  })
  .openapi('ErrorResponse');

export const SuccessResponseSchema = z
  .object({
    success: z.literal(true),
    message: z.string(),
  })
  .openapi('SuccessResponse');

export const PaginatedMetaSchema = z
  .object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    total_pages: z.number().int().nonnegative(),
  })
  .openapi('PaginatedMeta');
