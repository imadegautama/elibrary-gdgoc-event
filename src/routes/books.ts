import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import type { AppEnv } from '../types';
import { authMiddleware, adminOnly } from '../middleware/auth';
import {
  CreateBookSchema,
  UpdateBookSchema,
  BookSchema,
  BookListQuerySchema,
  BookListResponseSchema,
  BookResponseSchema,
} from '../schemas/book.schema';
import {
  IdParamSchema,
  ErrorResponseSchema,
  SuccessResponseSchema,
} from '../schemas/common.schema';
import * as bookService from '../services/book.service';

const app = new OpenAPIHono<AppEnv>();

// Apply auth middleware to all routes in this file
app.use('*', authMiddleware);

// GET / — List books with pagination + search/filter
const listBooksRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Books'],
  summary: 'List books with search and filter',
  security: [{ Bearer: [] }],
  request: {
    query: BookListQuerySchema,
  },
  responses: {
    200: {
      description: 'List of books',
      content: {
        'application/json': {
          schema: BookListResponseSchema,
        },
      },
    },
  },
});

app.openapi(listBooksRoute, async (c) => {
  const { page, limit, search, author_id, category_id } = c.req.valid('query');
  const db = c.env.DB;

  const { books, total } = await bookService.listBooks(db, {
    page,
    limit,
    search,
    author_id,
    category_id,
  });

  return c.json({
    success: true as const,
    data: books,
    meta: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
});

// GET /:id — Get book detail with JOINed author_name, category_name
const getBookRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Books'],
  summary: 'Get a book by ID',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Book details',
      content: {
        'application/json': {
          schema: BookResponseSchema,
        },
      },
    },
    404: {
      description: 'Book not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(getBookRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const book = await bookService.getBook(db, id);

  if (!book) {
    return c.json({ success: false as const, error: 'Book not found' }, 404);
  }

  return c.json({ success: true as const, data: book }, 200);
});

// POST / — Create book (admin only)
const createBookRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Books'],
  summary: 'Create a new book',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateBookSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Book created',
      content: {
        'application/json': {
          schema: BookResponseSchema,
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

app.openapi(createBookRoute, async (c) => {
  const body = c.req.valid('json');
  const db = c.env.DB;

  try {
    const book = await bookService.createBook(db, body);
    return c.json({ success: true as const, data: book }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create book';
    return c.json({ success: false as const, error: message }, 400);
  }
});

// PUT /:id — Update book (admin only)
const updateBookRoute = createRoute({
  method: 'put',
  path: '/{id}',
  tags: ['Books'],
  summary: 'Update a book',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
    body: {
      content: {
        'application/json': {
          schema: UpdateBookSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Book updated',
      content: {
        'application/json': {
          schema: BookResponseSchema,
        },
      },
    },
    404: {
      description: 'Book not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(updateBookRoute, async (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const db = c.env.DB;

  const book = await bookService.updateBook(db, id, body);

  if (!book) {
    return c.json({ success: false as const, error: 'Book not found' }, 404);
  }

  return c.json({ success: true as const, data: book }, 200);
});

// DELETE /:id — Delete book (admin only)
const deleteBookRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Books'],
  summary: 'Delete a book',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Book deleted',
      content: {
        'application/json': {
          schema: SuccessResponseSchema,
        },
      },
    },
    404: {
      description: 'Book not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(deleteBookRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const deleted = await bookService.deleteBook(db, id);

  if (!deleted) {
    return c.json({ success: false as const, error: 'Book not found' }, 404);
  }

  return c.json({ success: true as const, message: 'Book deleted successfully' }, 200);
});

export default app;
