import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware, getAuth } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { createSupabaseAdmin } from '../lib/supabaseAdmin';
import { createClient, getClientDetail, listClients } from '../services/clientsService';
import type { Env } from '../types';

const clients = new Hono<{ Bindings: Env }>();

clients.use('*', authMiddleware);

clients.get('/', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const q = c.req.query('q');
  const ownerId = c.req.query('ownerId');
  try {
    const data = await listClients(db, auth, q, ownerId);
    return c.json({ clients: data });
  } catch (e) {
    throw new HTTPException(400, { message: (e as Error).message });
  }
});

clients.post('/', requireRole('sales', 'manager'), async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const body = await c.req.json();
  try {
    const client = await createClient(db, auth, body);
    return c.json({ client }, 201);
  } catch (e) {
    throw new HTTPException(400, { message: (e as Error).message });
  }
});

clients.get('/:clientId', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  try {
    const detail = await getClientDetail(db, auth, c.req.param('clientId'));
    return c.json(detail);
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 404, { message: msg });
  }
});

export default clients;
