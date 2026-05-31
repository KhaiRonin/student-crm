import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/apiClient';
import { formatStage } from '@/lib/utils';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingScreen } from '@/components/ui/loading';
import { StatCard } from '@/components/ui/stat-card';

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

  if (isLoading) return <LoadingScreen label="Loading dashboard..." />;
  if (error) return <p className="text-[var(--color-destructive)]">{(error as Error).message}</p>;
  if (!data) return null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Overview of conversations, pipeline health, and recent team activity."
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open chats" value={data.totals.openChats} />
        <StatCard label="Unassigned" value={data.totals.unassigned} hint="Awaiting assignment" />
        <StatCard label="Active deals" value={data.totals.activeDeals} />
        <StatCard label="Won deals" value={data.totals.wonDeals} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Conversations by status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 pt-0">
            {Object.entries(data.conversationsByStatus).map(([status, count]) => (
              <div
                key={status}
                className="table-row-hover flex items-center justify-between rounded-md px-2 py-2.5 text-sm"
              >
                <span className="capitalize text-[var(--color-foreground)]">{status}</span>
                <span className="font-semibold tabular-nums text-[var(--color-primary)]">{count}</span>
              </div>
            ))}
            <div className="mt-2 flex items-center justify-between rounded-md bg-[var(--color-accent)] px-2 py-2.5 text-sm font-medium">
              <span>Unassigned queue</span>
              <span className="tabular-nums text-[var(--color-gold)]">{data.unassignedConversationCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deals by stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 pt-0">
            {Object.entries(data.dealsByStage).map(([stage, count]) => (
              <div
                key={stage}
                className="table-row-hover flex items-center justify-between rounded-md px-2 py-2.5 text-sm"
              >
                <span>{formatStage(stage)}</span>
                <span className="font-semibold tabular-nums">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deals by owner</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 pt-0">
            {Object.entries(data.dealsByOwner).map(([ownerId, count]) => (
              <div
                key={ownerId}
                className="table-row-hover flex items-center justify-between rounded-md px-2 py-2.5 text-sm"
              >
                <span>{ownerId === 'unassigned' ? 'Unassigned' : data.ownerNames[ownerId] ?? ownerId}</span>
                <span className="font-semibold tabular-nums">{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          {data.recentActivity.length === 0 && (
            <p className="text-sm text-[var(--color-muted-foreground)]">No activity yet.</p>
          )}
          {data.recentActivity.map((item, index) => (
            <div
              key={`${item.createdAt}-${index}`}
              className="rounded-lg border border-[var(--color-border)]/80 bg-[var(--color-background)] px-4 py-3"
            >
              <p className="text-sm">{item.text}</p>
              <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">{item.actor}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
