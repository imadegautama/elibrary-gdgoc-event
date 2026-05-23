import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import type { AppEnv } from '../types';
import { authMiddleware, adminOnly } from '../middleware/auth';
import {
  CreateAuthorSchema,
  UpdateAuthorSchema,
  AuthorSchema,
  AuthorListResponseSchema,
  AuthorResponseSchema,
} from '../schemas/author.schema';
import {
  IdParamSchema,
  PaginationQuerySchema,
  ErrorResponseSchema,
  SuccessResponseSchema,
} from '../schemas/common.schema';
import * as authorService from '../services/author.service';

const app = new OpenAPIHono<AppEnv>();

// Apply auth middleware to all routes in this file
app.use('*', authMiddleware);

// GET / — List authors with pagination
const listAuthorsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Authors'],
  summary: 'List all authors',
  security: [{ Bearer: [] }],
  request: {
    query: PaginationQuerySchema,
  },
  responses: {
    200: {
      description: 'List of authors',
      content: {
        'application/json': {
          schema: AuthorListResponseSchema,
        },
      },
    },
  },
});

app.openapi(listAuthorsRoute, async (c) => {
  const { page, limit } = c.req.valid('query');
  const db = c.env.DB;

  const { authors, total } = await authorService.listAuthors(db, page, limit);

  return c.json({
    success: true as const,
    data: authors,
    meta: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
});

// GET /:id — Get author by ID
const getAuthorRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Authors'],
  summary: 'Get an author by ID',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Author details',
      content: {
        'application/json': {
          schema: AuthorResponseSchema,
        },
      },
    },
    404: {
      description: 'Author not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(getAuthorRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const author = await authorService.getAuthor(db, id);

  if (!author) {
    return c.json({ success: false as const, error: 'Author not found' }, 404);
  }

  return c.json({ success: true as const, data: author }, 200);
});

// POST / — Create author (admin only)
const createAuthorRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Authors'],
  summary: 'Create a new author',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateAuthorSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Author created',
      content: {
        'application/json': {
          schema: AuthorResponseSchema,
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

app.openapi(createAuthorRoute, async (c) => {
  const body = c.req.valid('json');
  const db = c.env.DB;

  try {
    const author = await authorService.createAuthor(db, body);
    return c.json({ success: true as const, data: author }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create author';
    return c.json({ success: false as const, error: message }, 400);
  }
});

// PUT /:id — Update author (admin only)
const updateAuthorRoute = createRoute({
  method: 'put',
  path: '/{id}',
  tags: ['Authors'],
  summary: 'Update an author',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
    body: {
      content: {
        'application/json': {
          schema: UpdateAuthorSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Author updated',
      content: {
        'application/json': {
          schema: AuthorResponseSchema,
        },
      },
    },
    404: {
      description: 'Author not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(updateAuthorRoute, async (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const db = c.env.DB;

  const author = await authorService.updateAuthor(db, id, body);

  if (!author) {
    return c.json({ success: false as const, error: 'Author not found' }, 404);
  }

  return c.json({ success: true as const, data: author }, 200);
});

// DELETE /:id — Delete author (admin only)
const deleteAuthorRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Authors'],
  summary: 'Delete an author',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Author deleted',
      content: {
        'application/json': {
          schema: SuccessResponseSchema,
        },
      },
    },
    404: {
      description: 'Author not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(deleteAuthorRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const deleted = await authorService.deleteAuthor(db, id);

  if (!deleted) {
    return c.json({ success: false as const, error: 'Author not found' }, 404);
  }

  return c.json({ success: true as const, message: 'Author deleted successfully' }, 200);
});

export default app;
