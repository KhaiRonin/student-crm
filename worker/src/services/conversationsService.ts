import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthContext, ConversationStatus } from '../types';
import {
  canAccessThread,
  getClientRecordForProfile,
  isClient,
  isManager,
  isSales,
  senderTypeForRole,
} from '../lib/permissions';

export async function listConversations(
  db: SupabaseClient,
  auth: AuthContext,
  filter?: 'unassigned' | 'mine' | 'all',
) {
  let query = db
    .from('conversation_threads')
    .select(
      '*, client:clients(id, full_name, email), assignee:profiles!conversation_threads_assigned_to_fkey(id, full_name)',
    )
    .order('last_message_at', { ascending: false });

  if (isClient(auth)) {
    const ownClient = await getClientRecordForProfile(db, auth.userId);
    if (!ownClient) return [];
    query = query.eq('client_id', ownClient.id);
  } else if (isSales(auth)) {
    if (filter === 'unassigned') {
      query = query.is('assigned_to', null);
    } else if (filter === 'mine') {
      query = query.eq('assigned_to', auth.userId);
    } else {
      query = query.or(`assigned_to.eq.${auth.userId},assigned_to.is.null`);
    }
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createConversation(
  db: SupabaseClient,
  auth: AuthContext,
  input: { clientId?: string; subject: string; message: string },
) {
  let clientId = input.clientId;

  if (isClient(auth)) {
    const ownClient = await getClientRecordForProfile(db, auth.userId);
    if (!ownClient) {
      const { data: createdClient, error: clientError } = await db
        .from('clients')
        .insert({
          profile_id: auth.userId,
          full_name: auth.profile.full_name,
          email: `${auth.userId}@client.local`,
          created_by: auth.userId,
        })
        .select('*')
        .single();
      if (clientError) throw clientError;
      clientId = createdClient.id;
    } else {
      clientId = ownClient.id;
    }
  }

  if (!clientId) throw new Error('clientId is required');

  const { data: thread, error: threadError } = await db
    .from('conversation_threads')
    .insert({
      client_id: clientId,
      subject: input.subject,
      status: 'open',
    })
    .select('*')
    .single();

  if (threadError) throw threadError;

  const { data: message, error: messageError } = await db
    .from('conversation_messages')
    .insert({
      thread_id: thread.id,
      sender_id: auth.userId,
      sender_type: senderTypeForRole(auth.profile.role),
      body: input.message,
    })
    .select('*')
    .single();

  if (messageError) throw messageError;

  return { thread, message };
}

export async function getConversation(db: SupabaseClient, auth: AuthContext, threadId: string) {
  const { data: thread, error } = await db
    .from('conversation_threads')
    .select(
      '*, client:clients(id, full_name, email, profile_id), assignee:profiles!conversation_threads_assigned_to_fkey(id, full_name)',
    )
    .eq('id', threadId)
    .single();

  if (error || !thread) throw new Error('Conversation not found');

  const clientProfileId = thread.client?.profile_id ?? null;
  if (!canAccessThread(auth, thread.assigned_to, clientProfileId)) {
    throw new Error('Forbidden');
  }

  const { data: messages } = await db
    .from('conversation_messages')
    .select('*, sender:profiles!conversation_messages_sender_id_fkey(full_name)')
    .eq('thread_id', threadId)
    .order('created_at', { ascending: true });

  return { thread, messages: messages ?? [] };
}

export async function updateConversationStatus(
  db: SupabaseClient,
  auth: AuthContext,
  threadId: string,
  status: ConversationStatus,
) {
  const existing = await getConversation(db, auth, threadId);
  if (!isManager(auth) && !isSales(auth)) throw new Error('Forbidden');

  const { data, error } = await db
    .from('conversation_threads')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', threadId)
    .select('*')
    .single();

  if (error) throw error;
  return data ?? existing.thread;
}

export async function assignConversation(
  db: SupabaseClient,
  auth: AuthContext,
  threadId: string,
  assignedTo: string | null,
) {
  const existing = await getConversation(db, auth, threadId);

  if (isSales(auth)) {
    if (assignedTo !== auth.userId) throw new Error('Sales can only assign to themselves');
    if (existing.thread.assigned_to && existing.thread.assigned_to !== auth.userId) {
      throw new Error('Conversation already assigned');
    }
  } else if (!isManager(auth)) {
    throw new Error('Forbidden');
  }

  const { data, error } = await db
    .from('conversation_threads')
    .update({ assigned_to: assignedTo, updated_at: new Date().toISOString() })
    .eq('id', threadId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function sendMessage(
  db: SupabaseClient,
  auth: AuthContext,
  threadId: string,
  body: string,
) {
  const existing = await getConversation(db, auth, threadId);
  const clientProfileId = existing.thread.client?.profile_id ?? null;

  if (isSales(auth) && existing.thread.assigned_to !== auth.userId) {
    throw new Error('Conversation not assigned to you');
  }

  if (!canAccessThread(auth, existing.thread.assigned_to, clientProfileId)) {
    throw new Error('Forbidden');
  }

  const { data: message, error } = await db
    .from('conversation_messages')
    .insert({
      thread_id: threadId,
      sender_id: auth.userId,
      sender_type: senderTypeForRole(auth.profile.role),
      body,
    })
    .select('*, sender:profiles!conversation_messages_sender_id_fkey(full_name)')
    .single();

  if (error) throw error;

  await db
    .from('conversation_threads')
    .update({ last_message_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', threadId);

  return message;
}

export async function listTeamMembers(db: SupabaseClient) {
  const { data } = await db
    .from('profiles')
    .select('id, full_name, role')
    .in('role', ['sales', 'manager'])
    .order('full_name');
  return data ?? [];
}
