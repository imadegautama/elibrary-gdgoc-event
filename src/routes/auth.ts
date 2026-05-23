import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { sign } from 'hono/jwt';
import type { AppEnv } from '../types';
import {
  RegisterBodySchema,
  LoginBodySchema,
  AuthResponseSchema,
} from '../schemas/auth.schema';
import { ErrorResponseSchema } from '../schemas/common.schema';
import * as authService from '../services/auth.service';

const app = new OpenAPIHono<AppEnv>();

// POST /register
const registerRoute = createRoute({
  method: 'post',
  path: '/register',
  tags: ['Auth'],
  summary: 'Register a new member',
  request: {
    body: {
      content: {
        'application/json': {
          schema: RegisterBodySchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Member registered successfully',
      content: {
        'application/json': {
          schema: AuthResponseSchema,
        },
      },
    },
    400: {
      description: 'Validation error or email already exists',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(registerRoute, async (c) => {
  const body = c.req.valid('json');
  const db = c.env.DB;

  try {
    const member = await authService.registerMember(db, body);

    const now = Math.floor(Date.now() / 1000);
    const expiresIn = parseInt(c.env.JWT_EXPIRES_IN, 10) || 86400;
    const payload = {
      sub: String(member.id),
      email: member.email,
      role: member.role,
      exp: now + expiresIn,
    };

    const token = await sign(payload, c.env.JWT_SECRET);

    return c.json(
      {
        success: true as const,
        data: {
          token,
          member: {
            id: member.id,
            name: member.name,
            email: member.email,
            role: member.role,
          },
        },
      },
      201
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Registration failed';
    return c.json({ success: false as const, error: message }, 400);
  }
});

// POST /login
const loginRoute = createRoute({
  method: 'post',
  path: '/login',
  tags: ['Auth'],
  summary: 'Login with email and password',
  request: {
    body: {
      content: {
        'application/json': {
          schema: LoginBodySchema,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Login successful',
      content: {
        'application/json': {
          schema: AuthResponseSchema,
        },
      },
    },
    401: {
      description: 'Invalid credentials',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(loginRoute, async (c) => {
  const { email, password } = c.req.valid('json');
  const db = c.env.DB;

  const member = await authService.loginMember(db, email, password);

  if (!member) {
    return c.json({ success: false as const, error: 'Invalid email or password' }, 401);
  }

  const now = Math.floor(Date.now() / 1000);
  const expiresIn = parseInt(c.env.JWT_EXPIRES_IN, 10) || 86400;
  const payload = {
    sub: String(member.id),
    email: member.email,
    role: member.role,
    exp: now + expiresIn,
  };

  const token = await sign(payload, c.env.JWT_SECRET);

  return c.json(
    {
      success: true as const,
      data: {
        token,
        member: {
          id: member.id,
          name: member.name,
          email: member.email,
          role: member.role,
        },
      },
    },
    200
  );
});

export default app;
