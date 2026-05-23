import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import type { AppEnv } from '../types';
import { authMiddleware, adminOnly } from '../middleware/auth';
import {
  CreateCategorySchema,
  UpdateCategorySchema,
  CategorySchema,
  CategoryListResponseSchema,
  CategoryResponseSchema,
} from '../schemas/category.schema';
import {
  IdParamSchema,
  PaginationQuerySchema,
  ErrorResponseSchema,
  SuccessResponseSchema,
} from '../schemas/common.schema';
import * as categoryService from '../services/category.service';

const app = new OpenAPIHono<AppEnv>();

// Apply auth middleware to all routes in this file
app.use('*', authMiddleware);

// GET / — List categories with pagination
const listCategoriesRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Categories'],
  summary: 'List all categories',
  security: [{ Bearer: [] }],
  request: {
    query: PaginationQuerySchema,
  },
  responses: {
    200: {
      description: 'List of categories',
      content: {
        'application/json': {
          schema: CategoryListResponseSchema,
        },
      },
    },
  },
});

app.openapi(listCategoriesRoute, async (c) => {
  const { page, limit } = c.req.valid('query');
  const db = c.env.DB;

  const { categories, total } = await categoryService.listCategories(db, page, limit);

  return c.json({
    success: true as const,
    data: categories,
    meta: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
});

// GET /:id — Get category by ID
const getCategoryRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Categories'],
  summary: 'Get a category by ID',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Category details',
      content: {
        'application/json': {
          schema: CategoryResponseSchema,
        },
      },
    },
    404: {
      description: 'Category not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(getCategoryRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const category = await categoryService.getCategory(db, id);

  if (!category) {
    return c.json({ success: false as const, error: 'Category not found' }, 404);
  }

  return c.json({ success: true as const, data: category }, 200);
});

// POST / — Create category (admin only)
const createCategoryRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Categories'],
  summary: 'Create a new category',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateCategorySchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Category created',
      content: {
        'application/json': {
          schema: CategoryResponseSchema,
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

app.openapi(createCategoryRoute, async (c) => {
  const body = c.req.valid('json');
  const db = c.env.DB;

  try {
    const category = await categoryService.createCategory(db, body);
    return c.json({ success: true as const, data: category }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create category';
    return c.json({ success: false as const, error: message }, 400);
  }
});

// PUT /:id — Update category (admin only)
const updateCategoryRoute = createRoute({
  method: 'put',
  path: '/{id}',
  tags: ['Categories'],
  summary: 'Update a category',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
    body: {
      content: {
        'application/json': {
          schema: UpdateCategorySchema,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Category updated',
      content: {
        'application/json': {
          schema: CategoryResponseSchema,
        },
      },
    },
    404: {
      description: 'Category not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(updateCategoryRoute, async (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const db = c.env.DB;

  const category = await categoryService.updateCategory(db, id, body);

  if (!category) {
    return c.json({ success: false as const, error: 'Category not found' }, 404);
  }

  return c.json({ success: true as const, data: category }, 200);
});

// DELETE /:id — Delete category (admin only)
const deleteCategoryRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Categories'],
  summary: 'Delete a category',
  security: [{ Bearer: [] }],
  middleware: [adminOnly] as const,
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      description: 'Category deleted',
      content: {
        'application/json': {
          schema: SuccessResponseSchema,
        },
      },
    },
    404: {
      description: 'Category not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(deleteCategoryRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = c.env.DB;

  const deleted = await categoryService.deleteCategory(db, id);

  if (!deleted) {
    return c.json({ success: false as const, error: 'Category not found' }, 404);
  }

  return c.json({ success: true as const, message: 'Category deleted successfully' }, 200);
});

export default app;
