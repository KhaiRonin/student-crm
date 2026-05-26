import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { api } from '@/lib/apiClient';
import { formatStage } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function ClientHomePage() {
  const { profile } = useAuth();

  const {
    data: clientsData,
    isLoading: clientsLoading,
    isError: clientsError,
    error: clientsErrorMessage,
  } = useQuery({
    queryKey: ['my-clients'],
    queryFn: () => api.get<{ clients: Array<{ id: string }> }>('/api/clients'),
  });

  const clientId = clientsData?.clients?.[0]?.id;

  const {
    data,
    isLoading: detailLoading,
    isError: detailError,
    error: detailErrorMessage,
  } = useQuery({
    queryKey: ['client', clientId],
    queryFn: () => api.get(`/api/clients/${clientId}`),
    enabled: !!clientId,
  });

  if (clientsLoading || (clientId && detailLoading)) {
    return <div className="py-10 text-center text-sm text-[var(--color-muted-foreground)]">Loading profile...</div>;
  }

  if (clientsError || detailError) {
    return (
      <Card>
        <CardContent className="py-10">
          <p className="text-[var(--color-destructive)]">
            Could not load your data: {(clientsErrorMessage ?? detailErrorMessage)?.message ?? 'API request failed'}
          </p>
          <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
            Make sure the worker is running with `npm run dev`.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="py-10">
          <p>Welcome, {profile?.full_name}. Start a chat from the Conversations page to create your client profile.</p>
          <Link className="mt-4 inline-block text-[var(--color-primary)]" to="/conversations">
            Go to Conversations
          </Link>
        </CardContent>
      </Card>
    );
  }

  const { client, conversations, deals } = data as {
    client: { full_name: string; email: string; target_country: string | null };
    conversations: Array<{ id: string; subject: string; status: string }>;
    deals: Array<{ id: string; title: string; stage: string }>;
  };

  const activeDeal = deals.find((deal) => deal.stage !== 'won' && deal.stage !== 'lost');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">My Profile</h2>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          {client.full_name} · {client.email} · Target: {client.target_country ?? '-'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Deal Status</CardTitle>
        </CardHeader>
        <CardContent>
          {activeDeal ? (
            <div className="flex items-center justify-between">
              <span>{activeDeal.title}</span>
              <Badge>{formatStage(activeDeal.stage)}</Badge>
            </div>
          ) : (
            <p className="text-sm text-[var(--color-muted-foreground)]">No active deal yet.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>My Conversations</CardTitle>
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
            <CardTitle>My Deals</CardTitle>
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
    </div>
  );
}
