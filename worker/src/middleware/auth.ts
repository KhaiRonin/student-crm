import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { createSupabaseAdmin, createSupabaseUserClient } from '../lib/supabaseAdmin';
import type { AuthContext, Env, Profile } from '../types';

declare module 'hono' {
  interface ContextVariableMap {
    auth: AuthContext;
  }
}

export const authMiddleware = createMiddleware<{ Bindings: Env }>(async (c, next) => {
  const header = c.req.header('Authorization');
  if (!header?.startsWith('Bearer ')) {
    throw new HTTPException(401, { message: 'Missing authorization token' });
  }

  const token = header.slice('Bearer '.length);
  const userClient = createSupabaseUserClient(c.env, token);
  const { data: userData, error: userError } = await userClient.auth.getUser(token);

  if (userError || !userData.user) {
    throw new HTTPException(401, { message: 'Invalid token' });
  }

  const admin = createSupabaseAdmin(c.env);
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('*')
    .eq('id', userData.user.id)
    .single<Profile>();

  if (profileError || !profile) {
    throw new HTTPException(403, { message: 'Profile not found' });
  }

  c.set('auth', { userId: userData.user.id, profile });
  await next();
});

export function getAuth(c: { get: (key: 'auth') => AuthContext }): AuthContext {
  return c.get('auth');
}
