import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthContext, DealStage } from '../types';
import {
  canManageDeal,
  getClientRecordForProfile,
  isClient,
  isManager,
  isSales,
} from '../lib/permissions';

export async function listDeals(
  db: SupabaseClient,
  auth: AuthContext,
  filters: { stage?: DealStage; ownerId?: string; clientId?: string; q?: string },
) {
  let query = db
    .from('deals')
    .select(
      '*, client:clients(id, full_name, email), owner:profiles!deals_owner_id_fkey(id, full_name)',
    )
    .order('updated_at', { ascending: false });

  if (isClient(auth)) {
    const ownClient = await getClientRecordForProfile(db, auth.userId);
    if (!ownClient) return [];
    query = query.eq('client_id', ownClient.id);
  } else if (isSales(auth) && !filters.ownerId) {
    query = query.or(`owner_id.eq.${auth.userId},owner_id.is.null`);
  }

  if (filters.stage) query = query.eq('stage', filters.stage);
  if (filters.ownerId) query = query.eq('owner_id', filters.ownerId);
  if (filters.clientId) query = query.eq('client_id', filters.clientId);
  if (filters.q) query = query.ilike('title', `%${filters.q}%`);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createDeal(
  db: SupabaseClient,
  auth: AuthContext,
  input: {
    clientId: string;
    title: string;
    ownerId?: string;
    expectedIntake?: string;
    valueAmount?: number;
    valueCurrency?: string;
  },
) {
  if (!isSales(auth) && !isManager(auth)) throw new Error('Forbidden');

  const ownerId = input.ownerId ?? (isSales(auth) ? auth.userId : null);

  const { data: deal, error } = await db
    .from('deals')
    .insert({
      client_id: input.clientId,
      title: input.title,
      owner_id: ownerId,
      expected_intake: input.expectedIntake ?? null,
      value_amount: input.valueAmount ?? null,
      value_currency: input.valueCurrency ?? 'USD',
      stage: 'new_lead',
    })
    .select(
      '*, client:clients(id, full_name), owner:profiles!deals_owner_id_fkey(id, full_name)',
    )
    .single();

  if (error) throw error;

  await db.from('deal_stage_history').insert({
    deal_id: deal.id,
    from_stage: null,
    to_stage: 'new_lead',
    changed_by: auth.userId,
  });

  return deal;
}

export async function getDealDetail(db: SupabaseClient, auth: AuthContext, dealId: string) {
  const { data: deal, error } = await db
    .from('deals')
    .select(
      '*, client:clients(id, full_name, email, profile_id), owner:profiles!deals_owner_id_fkey(id, full_name)',
    )
    .eq('id', dealId)
    .single();

  if (error || !deal) throw new Error('Deal not found');

  if (isClient(auth)) {
    const ownClient = await getClientRecordForProfile(db, auth.userId);
    if (!ownClient || deal.client_id !== ownClient.id) throw new Error('Forbidden');
  } else if (isSales(auth) && deal.owner_id !== auth.userId && deal.owner_id !== null) {
    throw new Error('Forbidden');
  }

  const [{ data: notes }, { data: stageHistory }] = await Promise.all([
    db
      .from('deal_notes')
      .select('*, author:profiles!deal_notes_author_id_fkey(full_name)')
      .eq('deal_id', dealId)
      .order('created_at', { ascending: false }),
    db
      .from('deal_stage_history')
      .select('*, changer:profiles!deal_stage_history_changed_by_fkey(full_name)')
      .eq('deal_id', dealId)
      .order('created_at', { ascending: false }),
  ]);

  return { deal, notes: notes ?? [], stageHistory: stageHistory ?? [] };
}

export async function updateDealStage(
  db: SupabaseClient,
  auth: AuthContext,
  dealId: string,
  stage: DealStage,
  lostReason?: string,
) {
  const { deal } = await getDealDetail(db, auth, dealId);
  if (!canManageDeal(auth, deal.owner_id)) throw new Error('Forbidden');

  const { data: updated, error } = await db
    .from('deals')
    .update({
      stage,
      lost_reason: stage === 'lost' ? lostReason ?? null : deal.lost_reason,
      updated_at: new Date().toISOString(),
    })
    .eq('id', dealId)
    .select('*')
    .single();

  if (error) throw error;

  await db.from('deal_stage_history').insert({
    deal_id: dealId,
    from_stage: deal.stage,
    to_stage: stage,
    changed_by: auth.userId,
  });

  return updated;
}

export async function updateDealOwner(
  db: SupabaseClient,
  auth: AuthContext,
  dealId: string,
  ownerId: string | null,
) {
  const { deal } = await getDealDetail(db, auth, dealId);
  if (!isManager(auth) && !canManageDeal(auth, deal.owner_id)) {
    throw new Error('Forbidden');
  }

  const { data, error } = await db
    .from('deals')
    .update({ owner_id: ownerId, updated_at: new Date().toISOString() })
    .eq('id', dealId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function addDealNote(
  db: SupabaseClient,
  auth: AuthContext,
  dealId: string,
  body: string,
) {
  const { deal } = await getDealDetail(db, auth, dealId);
  if (!canManageDeal(auth, deal.owner_id)) throw new Error('Forbidden');

  const { data, error } = await db
    .from('deal_notes')
    .insert({ deal_id: dealId, author_id: auth.userId, body })
    .select('*, author:profiles!deal_notes_author_id_fkey(full_name)')
    .single();

  if (error) throw error;
  return data;
}
