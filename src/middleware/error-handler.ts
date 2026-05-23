import type { ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../types';

export const errorHandler: ErrorHandler<AppEnv> = (err, c) => {
  console.error(`[Error] ${err.message}`, err.stack);

  if (err instanceof HTTPException) {
    return c.json(
      { success: false, error: err.message },
      err.status
    );
  }

  return c.json(
    { success: false, error: 'Internal Server Error' },
    500
  );
};
