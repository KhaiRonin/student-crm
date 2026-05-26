import { Hono } from 'hono';
import { cors } from 'hono/cors';
import users from './routes/users';
import clients from './routes/clients';
import conversations from './routes/conversations';
import deals from './routes/deals';
import dashboard from './routes/dashboard';
import type { Env } from './types';

const app = new Hono<{ Bindings: Env }>();

app.use(
  '/api/*',
  cors({
    origin: (origin, c) => origin ?? c.env.FRONTEND_URL,
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  }),
);

app.get('/api/health', (c) => c.json({ ok: true }));

app.route('/api', users);
app.route('/api/clients', clients);
app.route('/api/conversations', conversations);
app.route('/api/deals', deals);
app.route('/api/dashboard', dashboard);

app.notFound((c) => c.json({ error: 'Not found' }, 404));

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: err.message || 'Internal server error' }, 500);
});

export default app;
