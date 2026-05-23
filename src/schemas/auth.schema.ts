import { z } from '@hono/zod-openapi';

export const RegisterBodySchema = z
  .object({
    name: z.string().min(1).max(255).openapi({ example: 'John Doe' }),
    email: z.string().email().openapi({ example: 'john@example.com' }),
    password: z.string().min(8).openapi({ example: 'securepass123' }),
    phone: z.string().max(20).optional().openapi({ example: '+6281234567890' }),
    address: z.string().max(500).optional().openapi({ example: '123 Main St' }),
  })
  .openapi('RegisterBody');

export const LoginBodySchema = z
  .object({
    email: z.string().email().openapi({ example: 'john@example.com' }),
    password: z.string().min(1).openapi({ example: 'securepass123' }),
  })
  .openapi('LoginBody');

export const AuthResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      token: z.string(),
      member: z.object({
        id: z.number(),
        name: z.string(),
        email: z.string(),
        role: z.enum(['admin', 'member']),
      }),
    }),
  })
  .openapi('AuthResponse');
