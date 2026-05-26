import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware, getAuth } from '../middleware/auth';
import { createSupabaseAdmin } from '../lib/supabaseAdmin';
import {
  addDealNote,
  createDeal,
  getDealDetail,
  listDeals,
  updateDealOwner,
  updateDealStage,
} from '../services/dealsService';
import type { DealStage, Env } from '../types';

const deals = new Hono<{ Bindings: Env }>();

deals.use('*', authMiddleware);

deals.get('/', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const stage = c.req.query('stage') as DealStage | undefined;
  const ownerId = c.req.query('ownerId');
  const clientId = c.req.query('clientId');
  const q = c.req.query('q');
  const data = await listDeals(db, auth, { stage, ownerId, clientId, q });
  return c.json({ deals: data });
});

deals.post('/', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const body = await c.req.json();
  try {
    const deal = await createDeal(db, auth, body);
    return c.json({ deal }, 201);
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 400, { message: msg });
  }
});

deals.get('/:dealId', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  try {
    const detail = await getDealDetail(db, auth, c.req.param('dealId'));
    return c.json(detail);
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 404, { message: msg });
  }
});

deals.patch('/:dealId/stage', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const { stage, lostReason } = await c.req.json<{ stage: DealStage; lostReason?: string }>();
  try {
    const deal = await updateDealStage(db, auth, c.req.param('dealId'), stage, lostReason);
    return c.json({ deal });
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 400, { message: msg });
  }
});

deals.patch('/:dealId/owner', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const { ownerId } = await c.req.json<{ ownerId: string | null }>();
  try {
    const deal = await updateDealOwner(db, auth, c.req.param('dealId'), ownerId);
    return c.json({ deal });
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 400, { message: msg });
  }
});

deals.post('/:dealId/notes', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const { body } = await c.req.json<{ body: string }>();
  try {
    const note = await addDealNote(db, auth, c.req.param('dealId'), body);
    return c.json({ note }, 201);
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 400, { message: msg });
  }
});

export default deals;
