import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { AppEnv } from '../types';
import { adminOnly } from '../middleware/auth';
import { authMiddleware } from '../middleware/auth';
import { ErrorResponseSchema, SuccessResponseSchema } from '../schemas/common.schema';
import * as fileService from '../services/file.service';

const app = new OpenAPIHono<AppEnv>();

// Upload file schema
const UploadResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({
      key: z.string(),
      size: z.number(),
      content_type: z.string(),
    }),
  })
  .openapi('UploadResponse');

const FileKeyParamSchema = z
  .object({
    key: z.string().openapi({ param: { name: 'key', in: 'path' }, example: 'covers/1234-book.jpg' }),
  })
  .openapi('FileKeyParam');

// POST /upload — Upload file to R2 (admin only)
const uploadRoute = createRoute({
  method: 'post',
  path: '/upload',
  tags: ['Files'],
  summary: 'Upload a file to R2 storage',
  security: [{ Bearer: [] }],
  middleware: [authMiddleware, adminOnly] as const,
  request: {
    body: {
      content: {
        'multipart/form-data': {
          schema: z.object({
            file: z.any().openapi({ type: 'string', format: 'binary' }),
            folder: z.string().optional().openapi({ example: 'covers' }),
          }),
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'File uploaded successfully',
      content: {
        'application/json': {
          schema: UploadResponseSchema,
        },
      },
    },
    400: {
      description: 'No file provided or upload error',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(uploadRoute, async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('file');
    const folder = formData.get('folder') as string | null;

    if (!file || !(file instanceof File)) {
      return c.json({ success: false as const, error: 'No file provided' }, 400);
    }

    const folderPath = folder || 'uploads';
    const timestamp = Date.now();
    const key = `${folderPath}/${timestamp}-${file.name}`;
    const contentType = file.type || 'application/octet-stream';

    await fileService.uploadFile(c.env.STORAGE, key, file.stream(), contentType);

    return c.json(
      {
        success: true as const,
        data: {
          key,
          size: file.size,
          content_type: contentType,
        },
      },
      201
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed';
    return c.json({ success: false as const, error: message }, 400);
  }
});

// GET /:key{.+} — Download/stream file from R2 (public, no auth)
const downloadRoute = createRoute({
  method: 'get',
  path: '/{key}',
  tags: ['Files'],
  summary: 'Download a file from R2 storage',
  request: {
    params: FileKeyParamSchema,
  },
  responses: {
    200: {
      description: 'File content',
    },
    404: {
      description: 'File not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

app.openapi(downloadRoute, async (c) => {
  const key = c.req.param('key');

  const object = await fileService.getFile(c.env.STORAGE, key);

  if (!object) {
    return c.json({ success: false as const, error: 'File not found' }, 404);
  }

  const headers = new Headers();
  headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
  if (object.size) {
    headers.set('Content-Length', String(object.size));
  }
  headers.set('Cache-Control', 'public, max-age=31536000');

  return new Response(object.body as ReadableStream, { headers });
});

// DELETE /:key{.+} — Delete file from R2 (admin only)
const deleteRoute = createRoute({
  method: 'delete',
  path: '/{key}',
  tags: ['Files'],
  summary: 'Delete a file from R2 storage',
  security: [{ Bearer: [] }],
  middleware: [authMiddleware, adminOnly] as const,
  request: {
    params: FileKeyParamSchema,
  },
  responses: {
    200: {
      description: 'File deleted',
      content: {
        'application/json': {
          schema: SuccessResponseSchema,
        },
      },
    },
  },
});

app.openapi(deleteRoute, async (c) => {
  const key = c.req.param('key');

  await fileService.deleteFile(c.env.STORAGE, key);

  return c.json({ success: true as const, message: 'File deleted successfully' }, 200);
});

export default app;
