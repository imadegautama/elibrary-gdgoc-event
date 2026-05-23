import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import type { AppEnv } from '../types';
import { authMiddleware, adminOnly } from '../middleware/auth';
import {
  FineSchema,
  FineListQuerySchema,
  FineListResponseSchema,
  FineResponseSchema,
  PayFineSchema,
} from '../schemas/fine.schema';
import {
  IdParamSchema,
  ErrorResponseSchema,
} from '../schemas/common.schema';
import * as fineService from '../services/fine.service';

const app = new OpenAPIHono<AppEnv>();

// Apply auth middleware to all routes in this file
app.use('*', authMiddleware);

// GET / — List fines with filters
const listFinesRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Fines'],
  summary: 'List fines with filters',
  security: [{ Bearer: [] }],
  request: {
    query: FineListQuerySchema,
  },
  responses: {
    200: {
      description: 'List of fines',
      content: {
        'application/json': {
          schema: FineListResponseSchema,
        },
      },
    },
  },
});

app.openapi(listFinesRoute, async (c) => {
  const { page, limit, status, member_id } = c.req.valid('query');
  const db = c.env.DB;

  const { fines, total } = await fineService.listFines(db, {
    page,
    limit,
    status,
    member_id,
  });

  return c.json({
    success: true as const,
    data: fines,
    meta: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
});

// GET /:id — Get fine detail
const getFineRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Fines'],
  summary: 'Get a fine by ID',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Fine details',
      content: {
        'application/json': {
          schema: FineResponseSchema,
        },
      },
    },
    404: {
      description: 'Fine not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(getFineRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const fine = await fineService.getFine(db, id);

  if (!fine) {
    return c.json({ success: false as const, error: 'Fine not found' }, 404);
  }

  return c.json({ success: true as const, data: fine }, 200);
});

// PUT /:id/pay — Pay a fine (admin only)
const payFineRoute = createRoute({
  method: 'put',
  path: '/{id}/pay',
  tags: ['Fines'],
  summary: 'Pay a fine',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
    body: {
      content: {
        'application/json': {
          schema: PayFineSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Fine paid successfully',
      content: {
        'application/json': {
          schema: FineResponseSchema,
        },
      },
    },
    400: {
      description: 'Fine already paid or other error',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    404: {
      description: 'Fine not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(payFineRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  try {
    const fine = await fineService.payFine(db, id);

    if (!fine) {
      return c.json({ success: false as const, error: 'Fine not found' }, 404);
    }

    return c.json({ success: true as const, data: fine }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to pay fine';
    return c.json({ success: false as const, error: message }, 400);
  }
});

export default app;
