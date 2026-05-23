import { OpenAPIHono } from '@hono/zod-openapi';
import { swaggerUI } from '@hono/swagger-ui';
import { cors } from 'hono/cors';
import type { AppEnv, Bindings } from './types';
import { errorHandler } from './middleware/error-handler';

// Route imports
import authRoutes from './routes/auth';
import authorRoutes from './routes/authors';
import categoryRoutes from './routes/categories';
import bookRoutes from './routes/books';
import memberRoutes from './routes/members';
import borrowingRoutes from './routes/borrowings';
import fineRoutes from './routes/fines';
import fileRoutes from './routes/files';

// Cron import
import { handleOverdueCheck } from './cron/overdue-checker';

const app = new OpenAPIHono<AppEnv>();

// Global middleware
app.use('*', cors());

// Global error handler
app.onError(errorHandler);

// Health check
app.get('/', (c) => {
  return c.json({ status: 'ok', service: 'elibrary-api' });
});

// Mount routes under /api
app.route('/api/auth', authRoutes);
app.route('/api/authors', authorRoutes);
app.route('/api/categories', categoryRoutes);
app.route('/api/books', bookRoutes);
app.route('/api/members', memberRoutes);
app.route('/api/borrowings', borrowingRoutes);
app.route('/api/fines', fineRoutes);
app.route('/api/files', fileRoutes);

// OpenAPI documentation
app.doc('/doc', {
  openapi: '3.0.0',
  info: {
    title: 'E-Library API',
    version: '1.0.0',
    description: 'REST API for E-Library Management System',
  },
  security: [{ Bearer: [] }],
});

// Register security scheme for OpenAPI
app.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

// Swagger UI
app.get('/ui', swaggerUI({ url: '/doc' }));

// Export with both fetch and scheduled handlers
export default {
  fetch: app.fetch,
  async scheduled(
    event: ScheduledController,
    env: Bindings,
    ctx: ExecutionContext
  ) {
    ctx.waitUntil(handleOverdueCheck(env));
  },
} satisfies ExportedHandler<Bindings>;
