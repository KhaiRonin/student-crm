import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthContext } from '../types';
import { isClient } from '../lib/permissions';

export async function getDashboard(db: SupabaseClient, auth: AuthContext) {
  if (isClient(auth)) {
    throw new Error('Forbidden');
  }

  const [{ data: threads }, { data: deals }, { data: owners }] = await Promise.all([
    db.from('conversation_threads').select('id, status, assigned_to'),
    db.from('deals').select('id, stage, owner_id'),
    db.from('profiles').select('id, full_name').eq('role', 'sales'),
  ]);

  const conversationsByStatus = { open: 0, pending: 0, closed: 0 };
  let unassignedCount = 0;

  for (const thread of threads ?? []) {
    conversationsByStatus[thread.status as keyof typeof conversationsByStatus] += 1;
    if (!thread.assigned_to) unassignedCount += 1;
  }

  const dealsByStage: Record<string, number> = {};
  const dealsByOwner: Record<string, number> = { unassigned: 0 };

  for (const deal of deals ?? []) {
    dealsByStage[deal.stage] = (dealsByStage[deal.stage] ?? 0) + 1;
    if (deal.owner_id) {
      dealsByOwner[deal.owner_id] = (dealsByOwner[deal.owner_id] ?? 0) + 1;
    } else {
      dealsByOwner.unassigned += 1;
    }
  }

  const ownerNames = Object.fromEntries((owners ?? []).map((o) => [o.id, o.full_name]));

  const [{ data: recentNotes }, { data: recentHistory }] = await Promise.all([
    db
      .from('deal_notes')
      .select('id, body, created_at, author:profiles!deal_notes_author_id_fkey(full_name)')
      .order('created_at', { ascending: false })
      .limit(5),
    db
      .from('deal_stage_history')
      .select(
        'id, from_stage, to_stage, created_at, changer:profiles!deal_stage_history_changed_by_fkey(full_name)',
      )
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const recentActivity = [
    ...(recentNotes ?? []).map((n) => ({
      type: 'note' as const,
      createdAt: n.created_at,
      text: n.body,
      actor: (n.author as { full_name?: string } | null)?.full_name ?? 'Unknown',
    })),
    ...(recentHistory ?? []).map((h) => ({
      type: 'stage_change' as const,
      createdAt: h.created_at,
      text: `Deal moved from ${h.from_stage ?? 'none'} to ${h.to_stage}`,
      actor: (h.changer as { full_name?: string } | null)?.full_name ?? 'Unknown',
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  return {
    conversationsByStatus,
    unassignedConversationCount: unassignedCount,
    dealsByStage,
    dealsByOwner,
    ownerNames,
    recentActivity,
    totals: {
      openChats: conversationsByStatus.open,
      unassigned: unassignedCount,
      activeDeals: (deals ?? []).filter((d) => d.stage !== 'won' && d.stage !== 'lost').length,
      wonDeals: dealsByStage.won ?? 0,
    },
  };
}
