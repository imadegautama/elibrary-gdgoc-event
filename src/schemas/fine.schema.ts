import { z } from '@hono/zod-openapi';
import { PaginatedMetaSchema, PaginationQuerySchema } from './common.schema';

export const FineSchema = z
  .object({
    id: z.number().int().positive(),
    borrowing_id: z.number().int(),
    member_id: z.number().int(),
    member_name: z.string(),
    amount: z.number().nonnegative(),
    reason: z.string(),
    status: z.enum(['unpaid', 'paid']),
    paid_at: z.string().nullable(),
    created_at: z.string(),
  })
  .openapi('Fine');

export const FineListQuerySchema = PaginationQuerySchema
  .extend({
    status: z
      .enum(['unpaid', 'paid'])
      .optional()
      .openapi({ param: { name: 'status', in: 'query' }, example: 'unpaid' }),
    member_id: z
      .string()
      .optional()
      .pipe(z.coerce.number().int().positive().optional())
      .openapi({ param: { name: 'member_id', in: 'query' }, example: '1' }),
  })
  .openapi('FineListQuery');

export const FineListResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.array(FineSchema),
    meta: PaginatedMetaSchema,
  })
  .openapi('FineListResponse');

export const FineResponseSchema = z
  .object({
    success: z.literal(true),
    data: FineSchema,
  })
  .openapi('FineResponse');

export const PayFineSchema = z
  .object({
    notes: z.string().max(1000).optional().openapi({ example: 'Paid in cash.' }),
  })
  .openapi('PayFine');
