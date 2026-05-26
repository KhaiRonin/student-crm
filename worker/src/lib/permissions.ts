import type { SupabaseClient } from '@supabase/supabase-js';
import type { AppRole, AuthContext } from '../types';

export async function getClientRecordForProfile(
  db: SupabaseClient,
  profileId: string,
) {
  const { data } = await db
    .from('clients')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle();
  return data;
}

export async function getSalesUserIds(db: SupabaseClient): Promise<string[]> {
  const { data } = await db.from('profiles').select('id').eq('role', 'sales');
  return (data ?? []).map((row) => row.id);
}

export function isManager(auth: AuthContext): boolean {
  return auth.profile.role === 'manager';
}

export function isSales(auth: AuthContext): boolean {
  return auth.profile.role === 'sales';
}

export function isClient(auth: AuthContext): boolean {
  return auth.profile.role === 'client';
}

export function canAccessClient(auth: AuthContext, clientProfileId: string | null): boolean {
  if (isManager(auth) || isSales(auth)) return true;
  return auth.userId === clientProfileId;
}

export function canManageDeal(auth: AuthContext, ownerId: string | null): boolean {
  if (isManager(auth)) return true;
  if (isSales(auth)) return ownerId === auth.userId;
  return false;
}

export function canAccessThread(
  auth: AuthContext,
  assignedTo: string | null,
  clientProfileId: string | null,
): boolean {
  if (isManager(auth)) return true;
  if (isSales(auth)) return assignedTo === auth.userId || assignedTo === null;
  return auth.userId === clientProfileId;
}

export function senderTypeForRole(role: AppRole): 'client' | 'team' {
  return role === 'client' ? 'client' : 'team';
}
