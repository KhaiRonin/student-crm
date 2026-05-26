import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware, getAuth } from '../middleware/auth';
import { createSupabaseAdmin } from '../lib/supabaseAdmin';
import { getCurrentProfile } from '../services/clientsService';
import type { Env } from '../types';

const users = new Hono<{ Bindings: Env }>();

users.use('*', authMiddleware);
users.get('/me', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const profile = await getCurrentProfile(db, auth);
  return c.json({ profile });
});

export default users;
