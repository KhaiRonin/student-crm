import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/apiClient';
import { formatStage } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface DashboardData {
  totals: {
    openChats: number;
    unassigned: number;
    activeDeals: number;
    wonDeals: number;
  };
  conversationsByStatus: Record<string, number>;
  unassignedConversationCount: number;
  dealsByStage: Record<string, number>;
  dealsByOwner: Record<string, number>;
  ownerNames: Record<string, string>;
  recentActivity: Array<{ type: string; text: string; actor: string; createdAt: string }>;
}

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardData>('/api/dashboard'),
  });

  if (isLoading) return <p>Loading dashboard...</p>;
  if (error) return <p className="text-[var(--color-destructive)]">{(error as Error).message}</p>;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Dashboard</h2>
        <p className="text-sm text-[var(--color-muted-foreground)]">Live totals from your CRM database.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          ['Open Chats', data.totals.openChats],
          ['Unassigned', data.totals.unassigned],
          ['Active Deals', data.totals.activeDeals],
          ['Won Deals', data.totals.wonDeals],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-[var(--color-muted-foreground)]">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Conversations by Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(data.conversationsByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between border-b py-2 text-sm last:border-0">
                <span className="capitalize">{status}</span>
                <span className="font-medium">{count}</span>
              </div>
            ))}
            <div className="flex items-center justify-between py-2 text-sm font-medium">
              <span>Unassigned queue</span>
              <span>{data.unassignedConversationCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deals by Stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(data.dealsByStage).map(([stage, count]) => (
              <div key={stage} className="flex items-center justify-between border-b py-2 text-sm last:border-0">
                <span>{formatStage(stage)}</span>
                <span className="font-medium">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deals by Owner</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(data.dealsByOwner).map(([ownerId, count]) => (
              <div key={ownerId} className="flex items-center justify-between border-b py-2 text-sm last:border-0">
                <span>{ownerId === 'unassigned' ? 'Unassigned' : data.ownerNames[ownerId] ?? ownerId}</span>
                <span className="font-medium">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.recentActivity.length === 0 && (
            <p className="text-sm text-[var(--color-muted-foreground)]">No activity yet.</p>
          )}
          {data.recentActivity.map((item, index) => (
            <div key={`${item.createdAt}-${index}`} className="rounded-md border p-3 text-sm">
              <p>{item.text}</p>
              <p className="mt-1 text-[var(--color-muted-foreground)]">{item.actor}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
