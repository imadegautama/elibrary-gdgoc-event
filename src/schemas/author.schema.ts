import { z } from '@hono/zod-openapi';
import { PaginatedMetaSchema } from './common.schema';

export const CreateAuthorSchema = z
  .object({
    name: z.string().min(1).max(255).openapi({ example: 'J.K. Rowling' }),
    bio: z.string().max(2000).optional().openapi({ example: 'British author best known for the Harry Potter series.' }),
  })
  .openapi('CreateAuthor');

export const UpdateAuthorSchema = z
  .object({
    name: z.string().min(1).max(255).optional().openapi({ example: 'J.K. Rowling' }),
    bio: z.string().max(2000).optional().openapi({ example: 'Updated bio.' }),
  })
  .openapi('UpdateAuthor');

export const AuthorSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    bio: z.string().nullable(),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .openapi('Author');

export const AuthorListResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.array(AuthorSchema),
    meta: PaginatedMetaSchema,
  })
  .openapi('AuthorListResponse');

export const AuthorResponseSchema = z
  .object({
    success: z.literal(true),
    data: AuthorSchema,
  })
  .openapi('AuthorResponse');
