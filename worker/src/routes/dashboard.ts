import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware, getAuth } from '../middleware/auth';
import { createSupabaseAdmin } from '../lib/supabaseAdmin';
import { getDashboard } from '../services/dashboardService';
import type { Env } from '../types';

const dashboard = new Hono<{ Bindings: Env }>();

dashboard.use('*', authMiddleware);

dashboard.get('/', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  try {
    const data = await getDashboard(db, auth);
    return c.json(data);
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 400, { message: msg });
  }
});

export default dashboard;
