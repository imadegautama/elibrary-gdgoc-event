import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import type { AppEnv } from '../types';
import { authMiddleware, adminOnly } from '../middleware/auth';
import {
  CreateBorrowingSchema,
  ReturnBorrowingSchema,
  BorrowingSchema,
  BorrowingListQuerySchema,
  BorrowingListResponseSchema,
  BorrowingResponseSchema,
} from '../schemas/borrowing.schema';
import {
  IdParamSchema,
  ErrorResponseSchema,
} from '../schemas/common.schema';
import * as borrowingService from '../services/borrowing.service';

const app = new OpenAPIHono<AppEnv>();

// Apply auth middleware to all routes in this file
app.use('*', authMiddleware);

// GET / — List borrowings with pagination + filters
const listBorrowingsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Borrowings'],
  summary: 'List borrowings with filters',
  security: [{ Bearer: [] }],
  request: {
    query: BorrowingListQuerySchema,
  },
  responses: {
    200: {
      description: 'List of borrowings',
      content: {
        'application/json': {
          schema: BorrowingListResponseSchema,
        },
      },
    },
  },
});

app.openapi(listBorrowingsRoute, async (c) => {
  const { page, limit, status, member_id } = c.req.valid('query');
  const db = c.env.DB;

  const { borrowings, total } = await borrowingService.listBorrowings(db, {
    page,
    limit,
    status,
    member_id,
  });

  return c.json({
    success: true as const,
    data: borrowings,
    meta: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
});

// GET /:id — Get borrowing detail
const getBorrowingRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Borrowings'],
  summary: 'Get a borrowing by ID',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Borrowing details',
      content: {
        'application/json': {
          schema: BorrowingResponseSchema,
        },
      },
    },
    404: {
      description: 'Borrowing not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(getBorrowingRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const borrowing = await borrowingService.getBorrowing(db, id);

  if (!borrowing) {
    return c.json({ success: false as const, error: 'Borrowing not found' }, 404);
  }

  return c.json({ success: true as const, data: borrowing }, 200);
});

// POST / — Create borrowing (admin only)
const createBorrowingRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Borrowings'],
  summary: 'Create a new borrowing',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateBorrowingSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Borrowing created',
      content: {
        'application/json': {
          schema: BorrowingResponseSchema,
        },
      },
    },
    400: {
      description: 'Validation error or business rule violation',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(createBorrowingRoute, async (c) => {
  const body = c.req.valid('json');
  const db = c.env.DB;
  const maxBorrowDays = parseInt(c.env.MAX_BORROW_DAYS, 10) || 14;

  try {
    const borrowing = await borrowingService.createBorrowing(db, body, maxBorrowDays);
    return c.json({ success: true as const, data: borrowing }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create borrowing';
    return c.json({ success: false as const, error: message }, 400);
  }
});

// PUT /:id/return — Return a borrowed book (admin only)
const returnBorrowingRoute = createRoute({
  method: 'put',
  path: '/{id}/return',
  tags: ['Borrowings'],
  summary: 'Return a borrowed book',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
    body: {
      content: {
        'application/json': {
          schema: ReturnBorrowingSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Book returned successfully',
      content: {
        'application/json': {
          schema: BorrowingResponseSchema,
        },
      },
    },
    400: {
      description: 'Already returned or other error',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    404: {
      description: 'Borrowing not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(returnBorrowingRoute, async (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const db = c.env.DB;

  try {
    const borrowing = await borrowingService.returnBorrowing(db, id, body.notes);

    if (!borrowing) {
      return c.json({ success: false as const, error: 'Borrowing not found' }, 404);
    }

    return c.json({ success: true as const, data: borrowing }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to return book';
    return c.json({ success: false as const, error: message }, 400);
  }
});

export default app;
