import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import type { AppRole, Env } from '../types';

export function requireRole(...roles: AppRole[]) {
  return createMiddleware<{ Bindings: Env }>(async (c, next) => {
    const auth = c.get('auth');
    if (!roles.includes(auth.profile.role)) {
      throw new HTTPException(403, { message: 'Insufficient permissions' });
    }
    await next();
  });
}
