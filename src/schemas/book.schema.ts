import { z } from '@hono/zod-openapi';
import { PaginatedMetaSchema, PaginationQuerySchema } from './common.schema';

export const CreateBookSchema = z
  .object({
    title: z.string().min(1).max(500).openapi({ example: 'Harry Potter and the Philosopher\'s Stone' }),
    isbn: z.string().max(20).optional().openapi({ example: '978-0-7475-3269-9' }),
    description: z.string().max(5000).optional().openapi({ example: 'A young wizard discovers his magical heritage.' }),
    author_id: z.number().int().positive().openapi({ example: 1 }),
    category_id: z.number().int().positive().openapi({ example: 1 }),
    publisher: z.string().max(255).optional().openapi({ example: 'Bloomsbury Publishing' }),
    published_year: z.number().int().min(1000).max(9999).optional().openapi({ example: 1997 }),
    language: z.string().max(50).optional().default('English').openapi({ example: 'English' }),
    pages: z.number().int().positive().optional().openapi({ example: 223 }),
    stock: z.number().int().nonnegative().openapi({ example: 5 }),
  })
  .openapi('CreateBook');

export const UpdateBookSchema = z
  .object({
    title: z.string().min(1).max(500).optional(),
    isbn: z.string().max(20).optional(),
    description: z.string().max(5000).optional(),
    author_id: z.number().int().positive().optional(),
    category_id: z.number().int().positive().optional(),
    publisher: z.string().max(255).optional(),
    published_year: z.number().int().min(1000).max(9999).optional(),
    language: z.string().max(50).optional(),
    pages: z.number().int().positive().optional(),
    stock: z.number().int().nonnegative().optional(),
  })
  .openapi('UpdateBook');

export const BookSchema = z
  .object({
    id: z.number().int().positive(),
    title: z.string(),
    isbn: z.string().nullable(),
    description: z.string().nullable(),
    author_id: z.number().int(),
    category_id: z.number().int(),
    author_name: z.string(),
    category_name: z.string(),
    publisher: z.string().nullable(),
    published_year: z.number().nullable(),
    language: z.string(),
    pages: z.number().nullable(),
    cover_url: z.string().nullable(),
    file_url: z.string().nullable(),
    stock: z.number().int(),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .openapi('Book');

export const BookListQuerySchema = PaginationQuerySchema
  .extend({
    search: z
      .string()
      .optional()
      .openapi({ param: { name: 'search', in: 'query' }, example: 'Harry Potter' }),
    author_id: z
      .string()
      .optional()
      .pipe(z.coerce.number().int().positive().optional())
      .openapi({ param: { name: 'author_id', in: 'query' }, example: '1' }),
    category_id: z
      .string()
      .optional()
      .pipe(z.coerce.number().int().positive().optional())
      .openapi({ param: { name: 'category_id', in: 'query' }, example: '1' }),
  })
  .openapi('BookListQuery');

export const BookListResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.array(BookSchema),
    meta: PaginatedMetaSchema,
  })
  .openapi('BookListResponse');

export const BookResponseSchema = z
  .object({
    success: z.literal(true),
    data: BookSchema,
  })
  .openapi('BookResponse');
