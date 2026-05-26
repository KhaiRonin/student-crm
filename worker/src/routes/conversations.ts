import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { authMiddleware, getAuth } from '../middleware/auth';
import { createSupabaseAdmin } from '../lib/supabaseAdmin';
import {
  assignConversation,
  createConversation,
  getConversation,
  listConversations,
  listTeamMembers,
  sendMessage,
  updateConversationStatus,
} from '../services/conversationsService';
import type { ConversationStatus, Env } from '../types';

const conversations = new Hono<{ Bindings: Env }>();

conversations.use('*', authMiddleware);

conversations.get('/', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const filter = c.req.query('filter') as 'unassigned' | 'mine' | 'all' | undefined;
  const data = await listConversations(db, auth, filter);
  return c.json({ conversations: data });
});

conversations.post('/', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const body = await c.req.json();
  try {
    const result = await createConversation(db, auth, body);
    return c.json(result, 201);
  } catch (e) {
    throw new HTTPException(400, { message: (e as Error).message });
  }
});

conversations.get('/team/members', async (c) => {
  const auth = getAuth(c);
  if (auth.profile.role === 'client') {
    throw new HTTPException(403, { message: 'Forbidden' });
  }
  const db = createSupabaseAdmin(c.env);
  const team = await listTeamMembers(db);
  return c.json({ team });
});

conversations.get('/:threadId', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  try {
    const detail = await getConversation(db, auth, c.req.param('threadId'));
    return c.json(detail);
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 404, { message: msg });
  }
});

conversations.patch('/:threadId/status', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const { status } = await c.req.json<{ status: ConversationStatus }>();
  try {
    const thread = await updateConversationStatus(db, auth, c.req.param('threadId'), status);
    return c.json({ thread });
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 400, { message: msg });
  }
});

conversations.patch('/:threadId/assign', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const { assignedTo } = await c.req.json<{ assignedTo: string | null }>();
  try {
    const thread = await assignConversation(db, auth, c.req.param('threadId'), assignedTo);
    return c.json({ thread });
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 400, { message: msg });
  }
});

conversations.post('/:threadId/messages', async (c) => {
  const auth = getAuth(c);
  const db = createSupabaseAdmin(c.env);
  const { body } = await c.req.json<{ body: string }>();
  try {
    const message = await sendMessage(db, auth, c.req.param('threadId'), body);
    return c.json({ message }, 201);
  } catch (e) {
    const msg = (e as Error).message;
    throw new HTTPException(msg === 'Forbidden' ? 403 : 400, { message: msg });
  }
});

export default conversations;
