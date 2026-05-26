import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthContext } from '../types';
import { getClientRecordForProfile, isClient, isManager, isSales } from '../lib/permissions';

export async function getCurrentProfile(db: SupabaseClient, auth: AuthContext) {
  return auth.profile;
}

export async function listClients(
  db: SupabaseClient,
  auth: AuthContext,
  q?: string,
  ownerId?: string,
) {
  if (isClient(auth)) {
    const own = await getClientRecordForProfile(db, auth.userId);
    return own ? [own] : [];
  }

  let query = db.from('clients').select('*, deals(id, title, stage)').order('created_at', {
    ascending: false,
  });

  if (q) {
    query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
  }

  if (ownerId && (isSales(auth) || isManager(auth))) {
    const { data: ownedDeals } = await db.from('deals').select('client_id').eq('owner_id', ownerId);
    const clientIds = [...new Set((ownedDeals ?? []).map((d) => d.client_id))];
    if (clientIds.length === 0) return [];
    query = query.in('id', clientIds);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createClient(
  db: SupabaseClient,
  auth: AuthContext,
  input: {
    fullName: string;
    email: string;
    phone?: string;
    country?: string;
    targetCountry?: string;
  },
) {
  const { data, error } = await db
    .from('clients')
    .insert({
      full_name: input.fullName,
      email: input.email,
      phone: input.phone ?? null,
      country: input.country ?? null,
      target_country: input.targetCountry ?? null,
      created_by: auth.userId,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function getClientDetail(db: SupabaseClient, auth: AuthContext, clientId: string) {
  const { data: client, error } = await db.from('clients').select('*').eq('id', clientId).single();
  if (error || !client) throw new Error('Client not found');

  if (isClient(auth) && client.profile_id !== auth.userId) {
    throw new Error('Forbidden');
  }

  const { data: conversations } = await db
    .from('conversation_threads')
    .select('*, assigned_profile:profiles!conversation_threads_assigned_to_fkey(full_name)')
    .eq('client_id', clientId)
    .order('last_message_at', { ascending: false });

  const { data: deals } = await db
    .from('deals')
    .select('*, owner:profiles!deals_owner_id_fkey(full_name)')
    .eq('client_id', clientId)
    .order('updated_at', { ascending: false });

  const dealIds = (deals ?? []).map((d) => d.id);
  const { data: stageHistory } = dealIds.length
    ? await db
        .from('deal_stage_history')
        .select('*, changer:profiles!deal_stage_history_changed_by_fkey(full_name)')
        .in('deal_id', dealIds)
        .order('created_at', { ascending: false })
        .limit(20)
    : { data: [] };

  const { data: notes } = dealIds.length
    ? await db
        .from('deal_notes')
        .select('*, author:profiles!deal_notes_author_id_fkey(full_name)')
        .in('deal_id', dealIds)
        .order('created_at', { ascending: false })
        .limit(20)
    : { data: [] };

  const activity = [
    ...(stageHistory ?? []).map((h) => ({
      type: 'stage_change' as const,
      createdAt: h.created_at,
      text: `Deal moved from ${h.from_stage ?? 'none'} to ${h.to_stage}`,
      actor: h.changer?.full_name ?? 'Unknown',
    })),
    ...(notes ?? []).map((n) => ({
      type: 'note' as const,
      createdAt: n.created_at,
      text: n.body,
      actor: n.author?.full_name ?? 'Unknown',
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return { client, conversations: conversations ?? [], deals: deals ?? [], activity };
}
