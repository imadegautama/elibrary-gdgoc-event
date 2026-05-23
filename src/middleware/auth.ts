import { jwt } from 'hono/jwt';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../types';

/**
 * JWT authentication middleware.
 * Verifies the JWT token and sets jwtPayload on the context.
 */
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const jwtMiddleware = jwt({
    secret: c.env.JWT_SECRET,
    alg: 'HS256',
  });

  return jwtMiddleware(c, async () => {
    const payload = c.get('jwtPayload');
    c.set('jwtPayload', payload as AppEnv['Variables']['jwtPayload']);
    await next();
  });
});

/**
 * Admin-only middleware. Must be used AFTER authMiddleware.
 * Checks that the authenticated user has role 'admin'.
 */
export const adminOnly = createMiddleware<AppEnv>(async (c, next) => {
  const payload = c.get('jwtPayload');

  if (!payload || payload.role !== 'admin') {
    throw new HTTPException(403, { message: 'Admin access required' });
  }

  await next();
});
