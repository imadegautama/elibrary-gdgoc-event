import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { AppEnv } from '../types';
import { authMiddleware, adminOnly } from '../middleware/auth';
import {
  CreateMemberSchema,
  UpdateMemberSchema,
  MemberSchema,
  MemberListResponseSchema,
  MemberResponseSchema,
} from '../schemas/member.schema';
import {
  IdParamSchema,
  PaginationQuerySchema,
  ErrorResponseSchema,
  SuccessResponseSchema,
} from '../schemas/common.schema';
import * as memberService from '../services/member.service';
import { hashPassword } from '../services/auth.service';

const app = new OpenAPIHono<AppEnv>();

// Apply auth middleware to all routes in this file
app.use('*', authMiddleware);

// GET /me — Get own profile (any authenticated member)
const getMeRoute = createRoute({
  method: 'get',
  path: '/me',
  tags: ['Members'],
  summary: 'Get current authenticated member profile',
  security: [{ Bearer: [] }],
  responses: {
    200: {
      description: 'Member profile',
      content: {
        'application/json': {
          schema: MemberResponseSchema,
        },
      },
    },
    404: {
      description: 'Member not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(getMeRoute, async (c) => {
  const payload = c.get('jwtPayload');
  const db = c.env.DB;

  const member = await memberService.getMember(db, parseInt(payload.sub, 10));

  if (!member) {
    return c.json({ success: false as const, error: 'Member not found' }, 404);
  }

  return c.json({ success: true as const, data: member }, 200);
});

// GET / — List members (admin only)
const listMembersRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Members'],
  summary: 'List all members',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    query: PaginationQuerySchema,
  },
  responses: {
    200: {
      description: 'List of members',
      content: {
        'application/json': {
          schema: MemberListResponseSchema,
        },
      },
    },
  },
});

app.openapi(listMembersRoute, async (c) => {
  const { page, limit } = c.req.valid('query');
  const db = c.env.DB;

  const { members, total } = await memberService.listMembers(db, page, limit);

  return c.json({
    success: true as const,
    data: members,
    meta: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
});

// GET /:id — Get member by ID (admin only)
const getMemberRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Members'],
  summary: 'Get a member by ID',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Member details',
      content: {
        'application/json': {
          schema: MemberResponseSchema,
        },
      },
    },
    404: {
      description: 'Member not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(getMemberRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const member = await memberService.getMember(db, id);

  if (!member) {
    return c.json({ success: false as const, error: 'Member not found' }, 404);
  }

  return c.json({ success: true as const, data: member }, 200);
});

// POST / — Create member (admin only)
const createMemberRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Members'],
  summary: 'Create a new member',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateMemberSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Member created',
      content: {
        'application/json': {
          schema: MemberResponseSchema,
        },
      },
    },
    400: {
      description: 'Validation error',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(createMemberRoute, async (c) => {
  const body = c.req.valid('json');
  const db = c.env.DB;

  try {
    const password_hash = await hashPassword(body.password);
    const member = await memberService.createMember(db, {
      name: body.name,
      email: body.email,
      password_hash,
      phone: body.phone,
      address: body.address,
      role: body.role,
    });
    return c.json({ success: true as const, data: member }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create member';
    return c.json({ success: false as const, error: message }, 400);
  }
});

// PUT /:id — Update member (admin only)
const updateMemberRoute = createRoute({
  method: 'put',
  path: '/{id}',
  tags: ['Members'],
  summary: 'Update a member',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
    body: {
      content: {
        'application/json': {
          schema: UpdateMemberSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Member updated',
      content: {
        'application/json': {
          schema: MemberResponseSchema,
        },
      },
    },
    404: {
      description: 'Member not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(updateMemberRoute, async (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const db = c.env.DB;

  const member = await memberService.updateMember(db, id, body);

  if (!member) {
    return c.json({ success: false as const, error: 'Member not found' }, 404);
  }

  return c.json({ success: true as const, data: member }, 200);
});

// DELETE /:id — Delete member (admin only)
const deleteMemberRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Members'],
  summary: 'Delete a member',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Member deleted',
      content: {
        'application/json': {
          schema: SuccessResponseSchema,
        },
      },
    },
    404: {
      description: 'Member not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(deleteMemberRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const deleted = await memberService.deleteMember(db, id);

  if (!deleted) {
    return c.json({ success: false as const, error: 'Member not found' }, 404);
  }

  return c.json({ success: true as const, message: 'Member deleted successfully' }, 200);
});

export default app;
