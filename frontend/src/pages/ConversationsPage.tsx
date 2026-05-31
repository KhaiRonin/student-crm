import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { api } from '@/lib/apiClient';
import { PageHeader } from '@/components/layout/PageHeader';
import { subscribeToTable } from '@/lib/realtime';
import { formatDate } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { ConversationStatus } from '@/lib/types';

export function ConversationsPage() {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [filter, setFilter] = useState<'all' | 'unassigned' | 'mine'>('all');
  const [reply, setReply] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [reassignTo, setReassignTo] = useState('');

  const { data: listData, isLoading, isError, error } = useQuery({
    queryKey: ['conversations', filter],
    queryFn: () => api.get(`/api/conversations?filter=${filter}`),
  });

  const { data: detailData } = useQuery({
    queryKey: ['conversation', threadId],
    queryFn: () => api.get(`/api/conversations/${threadId}`),
    enabled: !!threadId,
  });

  const { data: teamData } = useQuery({
    queryKey: ['team'],
    queryFn: () => api.get<{ team: Array<{ id: string; full_name: string; role: string }> }>('/api/conversations/team/members'),
    enabled: profile?.role !== 'client',
  });

  useEffect(() => {
    if (!threadId) return;
    return subscribeToTable('conversation_messages', queryClient, [['conversation', threadId]], `thread_id=eq.${threadId}`);
  }, [threadId, queryClient]);

  useEffect(() => {
    return subscribeToTable('conversation_threads', queryClient, [['conversations']]);
  }, [queryClient]);

  const sendMessage = useMutation({
    mutationFn: () => api.post(`/api/conversations/${threadId}/messages`, { body: reply }),
    onSuccess: () => {
      setReply('');
      queryClient.invalidateQueries({ queryKey: ['conversation', threadId] });
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  const assignToMe = useMutation({
    mutationFn: () => api.patch(`/api/conversations/${threadId}/assign`, { assignedTo: profile?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversation', threadId] });
      toast('Conversation assigned to you');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  const reassign = useMutation({
    mutationFn: () => api.patch(`/api/conversations/${threadId}/assign`, { assignedTo: reassignTo }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversation', threadId] });
      toast('Conversation reassigned');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  const updateStatus = useMutation({
    mutationFn: (status: ConversationStatus) =>
      api.patch(`/api/conversations/${threadId}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversation', threadId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast('Conversation status updated');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  const startConversation = useMutation({
    mutationFn: () =>
      api.post<{ thread: { id: string } }>('/api/conversations', {
        subject: newSubject,
        message: newMessage,
      }),
    onSuccess: (result) => {
      setNewSubject('');
      setNewMessage('');
      navigate(`/conversations/${result.thread.id}`);
      toast('Chat started');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  const conversations = (listData as { conversations: Array<any> } | undefined)?.conversations ?? [];
  const detail = detailData as { thread: any; messages: Array<any> } | undefined;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Conversations"
        description="Realtime chat queue — assign, reply, and manage conversation status."
      />

      {profile?.role === 'client' && (
        <Card>
          <CardHeader>
            <CardTitle>Start a new chat</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Subject" value={newSubject} onChange={(e) => setNewSubject(e.target.value)} />
            <Textarea placeholder="How can we help?" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} />
            <Button onClick={() => startConversation.mutate()} disabled={!newSubject || !newMessage}>
              Start chat
            </Button>
          </CardContent>
        </Card>
      )}

      {profile?.role !== 'client' && (
        <Tabs value={filter} onValueChange={(value) => setFilter(value as typeof filter)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unassigned">Unassigned</TabsTrigger>
            <TabsTrigger value="mine">Mine</TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      {isError && (
        <p className="text-sm text-[var(--color-destructive)]">{(error as Error).message}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Queue</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {isLoading && <p className="text-sm text-[var(--color-muted-foreground)]">Loading...</p>}
            {!isLoading && conversations.length === 0 && (
              <p className="text-sm text-[var(--color-muted-foreground)]">No conversations in this queue.</p>
            )}
            {conversations.map((thread) => (
              <Link
                key={thread.id}
                to={`/conversations/${thread.id}`}
                className={`block rounded-lg border p-3.5 text-sm transition-all ${threadId === thread.id ? 'border-[var(--color-gold)] bg-[var(--color-gold-soft)]/40 shadow-sm' : 'border-[var(--color-border)] hover:border-[var(--color-gold)]/50'}`}
              >
                <div className="font-medium">{thread.subject}</div>
                <div className="mt-1 text-[var(--color-muted-foreground)]">
                  {thread.assignee?.full_name ?? 'Unassigned'} · {thread.status}
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          {detail ? (
            <>
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle>{detail.thread.subject}</CardTitle>
                  <p className="text-sm text-[var(--color-muted-foreground)]">
                    {detail.thread.client?.full_name} · Owner: {detail.thread.assignee?.full_name ?? 'Unassigned'}
                  </p>
                </div>
                <Badge>{detail.thread.status}</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-md border p-4">
                  {detail.messages.map((message) => (
                    <div key={message.id} className="rounded-md bg-[var(--color-muted)]/40 p-3 text-sm">
                      <p className="font-medium">{message.sender?.full_name ?? 'User'}</p>
                      <p className="mt-1">{message.body}</p>
                      <p className="mt-2 text-xs text-[var(--color-muted-foreground)]">{formatDate(message.created_at)}</p>
                    </div>
                  ))}
                </div>

                {profile?.role !== 'client' && (
                  <div className="flex flex-wrap gap-2">
                    {!detail.thread.assigned_to && profile?.role === 'sales' && (
                      <Button onClick={() => assignToMe.mutate()}>Assign to me</Button>
                    )}
                    {profile?.role === 'manager' && (
                      <>
                        <Select value={reassignTo} onValueChange={setReassignTo}>
                          <SelectTrigger className="w-[220px]">
                            <SelectValue placeholder="Reassign to..." />
                          </SelectTrigger>
                          <SelectContent>
                            {(teamData?.team ?? []).map((member) => (
                              <SelectItem key={member.id} value={member.id}>
                                {member.full_name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button variant="outline" onClick={() => reassign.mutate()} disabled={!reassignTo}>
                          Reassign
                        </Button>
                      </>
                    )}
                    <Select
                      value={detail.thread.status}
                      onValueChange={(value) => updateStatus.mutate(value as ConversationStatus)}
                    >
                      <SelectTrigger className="w-[160px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="flex gap-2">
                  <Textarea
                    placeholder="Reply..."
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    className="min-h-[80px]"
                  />
                  <Button onClick={() => sendMessage.mutate()} disabled={!reply || !threadId}>
                    Send
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="py-16 text-center text-[var(--color-muted-foreground)]">
              Select a conversation to open the workspace.
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
