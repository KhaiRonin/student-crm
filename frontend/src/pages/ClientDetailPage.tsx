import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { api } from '@/lib/apiClient';
import { formatDate, formatStage } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

export function ClientDetailPage() {
  const { clientId = '' } = useParams();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dealForm, setDealForm] = useState({
    title: '',
    expectedIntake: '',
    valueAmount: '',
    valueCurrency: 'USD',
  });
  const [chatSubject, setChatSubject] = useState('');
  const [chatMessage, setChatMessage] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['client', clientId],
    queryFn: () => api.get(`/api/clients/${clientId}`),
    enabled: !!clientId,
  });

  const createDeal = useMutation({
    mutationFn: () =>
      api.post('/api/deals', {
        clientId,
        title: dealForm.title,
        ownerId: profile?.role === 'sales' ? profile.id : undefined,
        expectedIntake: dealForm.expectedIntake || undefined,
        valueAmount: dealForm.valueAmount ? Number(dealForm.valueAmount) : undefined,
        valueCurrency: dealForm.valueCurrency,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', clientId] });
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      setDealForm({ title: '', expectedIntake: '', valueAmount: '', valueCurrency: 'USD' });
      toast('Deal created');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  const createChat = useMutation({
    mutationFn: () =>
      api.post('/api/conversations', {
        clientId,
        subject: chatSubject,
        message: chatMessage,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client', clientId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setChatSubject('');
      setChatMessage('');
      toast('Chat started');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  if (isLoading) return <p>Loading client...</p>;
  if (isError) return <p className="text-[var(--color-destructive)]">{(error as Error).message}</p>;
  if (!data) return <p>Client not found.</p>;

  const { client, conversations, deals, activity } = data as {
    client: {
      full_name: string;
      email: string;
      phone: string | null;
      target_country: string | null;
    };
    conversations: Array<{ id: string; subject: string; status: string }>;
    deals: Array<{ id: string; title: string; stage: string }>;
    activity: Array<{ text: string; actor: string; createdAt: string }>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">{client.full_name}</h2>
          <p className="text-sm text-[var(--color-muted-foreground)]">
            {client.email} · {client.phone ?? 'No phone'} · Target: {client.target_country ?? '-'}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>New Deal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={dealForm.title}
                onChange={(e) => setDealForm({ ...dealForm, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Expected intake</Label>
              <Input
                placeholder="Fall 2026"
                value={dealForm.expectedIntake}
                onChange={(e) => setDealForm({ ...dealForm, expectedIntake: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Value amount</Label>
                <Input
                  type="number"
                  value={dealForm.valueAmount}
                  onChange={(e) => setDealForm({ ...dealForm, valueAmount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Input
                  value={dealForm.valueCurrency}
                  onChange={(e) => setDealForm({ ...dealForm, valueCurrency: e.target.value })}
                />
              </div>
            </div>
            <Button onClick={() => createDeal.mutate()} disabled={!dealForm.title || createDeal.isPending}>
              Create deal
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>New Chat</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Subject" value={chatSubject} onChange={(e) => setChatSubject(e.target.value)} />
            <Input placeholder="First message" value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} />
            <Button onClick={() => createChat.mutate()} disabled={!chatSubject || !chatMessage || createChat.isPending}>
              Start chat
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Conversations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {conversations.length === 0 && (
              <p className="text-sm text-[var(--color-muted-foreground)]">No conversations yet.</p>
            )}
            {conversations.map((thread) => (
              <Link key={thread.id} to={`/conversations/${thread.id}`} className="flex items-center justify-between rounded-md border p-3">
                <span>{thread.subject}</span>
                <Badge variant="secondary">{thread.status}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {deals.length === 0 && (
              <p className="text-sm text-[var(--color-muted-foreground)]">No deals yet.</p>
            )}
            {deals.map((deal) => (
              <Link key={deal.id} to={`/deals/${deal.id}`} className="flex items-center justify-between rounded-md border p-3">
                <span>{deal.title}</span>
                <Badge>{formatStage(deal.stage)}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {activity.length === 0 && (
            <p className="text-sm text-[var(--color-muted-foreground)]">No activity yet.</p>
          )}
          {activity.map((item, index) => (
            <div key={`${item.createdAt}-${index}`} className="rounded-md border p-3 text-sm">
              <p>{item.text}</p>
              <p className="mt-1 text-[var(--color-muted-foreground)]">
                {item.actor} · {formatDate(item.createdAt)}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
