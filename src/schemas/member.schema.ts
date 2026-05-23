import { z } from '@hono/zod-openapi';
import { PaginatedMetaSchema } from './common.schema';

export const CreateMemberSchema = z
  .object({
    name: z.string().min(1).max(255).openapi({ example: 'Jane Smith' }),
    email: z.string().email().openapi({ example: 'jane@example.com' }),
    password: z.string().min(8).openapi({ example: 'securepass123' }),
    phone: z.string().max(20).optional().openapi({ example: '+6281234567890' }),
    address: z.string().max(500).optional().openapi({ example: '456 Oak Ave' }),
    role: z.enum(['admin', 'member']).optional().default('member').openapi({ example: 'member' }),
  })
  .openapi('CreateMember');

export const UpdateMemberSchema = z
  .object({
    name: z.string().min(1).max(255).optional(),
    email: z.string().email().optional(),
    phone: z.string().max(20).optional(),
    address: z.string().max(500).optional(),
    role: z.enum(['admin', 'member']).optional(),
    status: z.enum(['active', 'inactive', 'suspended']).optional(),
  })
  .openapi('UpdateMember');

export const MemberSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    email: z.string(),
    phone: z.string().nullable(),
    address: z.string().nullable(),
    role: z.enum(['admin', 'member']),
    membership_date: z.string(),
    status: z.enum(['active', 'inactive', 'suspended']),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .openapi('Member');

export const MemberListResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.array(MemberSchema),
    meta: PaginatedMetaSchema,
  })
  .openapi('MemberListResponse');

export const MemberResponseSchema = z
  .object({
    success: z.literal(true),
    data: MemberSchema,
  })
  .openapi('MemberResponse');
