import { z } from '@hono/zod-openapi';
import { PaginatedMetaSchema, PaginationQuerySchema } from './common.schema';

export const CreateBorrowingSchema = z
  .object({
    book_id: z.number().int().positive().openapi({ example: 1 }),
    member_id: z.number().int().positive().openapi({ example: 1 }),
    notes: z.string().max(1000).optional().openapi({ example: 'Borrowed for research.' }),
  })
  .openapi('CreateBorrowing');

export const ReturnBorrowingSchema = z
  .object({
    notes: z.string().max(1000).optional().openapi({ example: 'Returned in good condition.' }),
  })
  .openapi('ReturnBorrowing');

export const BorrowingSchema = z
  .object({
    id: z.number().int().positive(),
    book_id: z.number().int(),
    member_id: z.number().int(),
    book_title: z.string(),
    member_name: z.string(),
    borrow_date: z.string(),
    due_date: z.string(),
    return_date: z.string().nullable(),
    status: z.enum(['borrowed', 'returned', 'overdue']),
    notes: z.string().nullable(),
    created_at: z.string(),
  })
  .openapi('Borrowing');

export const BorrowingListQuerySchema = PaginationQuerySchema
  .extend({
    status: z
      .enum(['borrowed', 'returned', 'overdue'])
      .optional()
      .openapi({ param: { name: 'status', in: 'query' }, example: 'borrowed' }),
    member_id: z
      .string()
      .optional()
      .pipe(z.coerce.number().int().positive().optional())
      .openapi({ param: { name: 'member_id', in: 'query' }, example: '1' }),
  })
  .openapi('BorrowingListQuery');

export const BorrowingListResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.array(BorrowingSchema),
    meta: PaginatedMetaSchema,
  })
  .openapi('BorrowingListResponse');

export const BorrowingResponseSchema = z
  .object({
    success: z.literal(true),
    data: BorrowingSchema,
  })
  .openapi('BorrowingResponse');
