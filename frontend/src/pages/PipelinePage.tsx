import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/apiClient';
import { subscribeToTable } from '@/lib/realtime';
import { PIPELINE_STAGES } from '@/lib/types';
import { formatStage } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function PipelinePage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [ownerId, setOwnerId] = useState('all');
  const [search, setSearch] = useState('');
  const [lostPrompt, setLostPrompt] = useState<{ dealId: string; previousStage: string } | null>(null);
  const [lostReason, setLostReason] = useState('');

  const { data: dealsData, isLoading, isError, error } = useQuery({
    queryKey: ['deals', ownerId, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (ownerId !== 'all') params.set('ownerId', ownerId);
      if (search) params.set('q', search);
      const query = params.toString();
      return api.get(`/api/deals${query ? `?${query}` : ''}`);
    },
  });

  const { data: teamData } = useQuery({
    queryKey: ['team'],
    queryFn: () => api.get<{ team: Array<{ id: string; full_name: string }> }>('/api/conversations/team/members'),
  });

  useEffect(() => {
    return subscribeToTable('deals', queryClient, [['deals']]);
  }, [queryClient]);

  const moveStage = useMutation({
    mutationFn: ({ dealId, stage, lostReason: reason }: { dealId: string; stage: string; lostReason?: string }) =>
      api.patch(`/api/deals/${dealId}/stage`, { stage, lostReason: reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      toast('Deal stage updated');
      setLostPrompt(null);
      setLostReason('');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  function handleStageChange(dealId: string, currentStage: string, nextStage: string) {
    if (nextStage === 'lost') {
      setLostPrompt({ dealId, previousStage: currentStage });
      setLostReason('');
      return;
    }
    moveStage.mutate({ dealId, stage: nextStage });
  }

  const deals = (dealsData as { deals: Array<any> } | undefined)?.deals ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">Pipeline</h2>
          <p className="text-sm text-[var(--color-muted-foreground)]">Move deals through the sales funnel.</p>
        </div>
        <div className="flex gap-3">
          <Select value={ownerId} onValueChange={setOwnerId}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Owner" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All owners</SelectItem>
              {(teamData?.team ?? []).map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {member.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input placeholder="Search deals..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-[220px]" />
        </div>
      </div>

      {isError && <p className="text-sm text-[var(--color-destructive)]">{(error as Error).message}</p>}

      {lostPrompt && (
        <Card>
          <CardHeader>
            <CardTitle>Mark deal as lost</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label>Lost reason</Label>
              <Textarea
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="Why was this deal lost?"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() =>
                  moveStage.mutate({
                    dealId: lostPrompt.dealId,
                    stage: 'lost',
                    lostReason: lostReason || undefined,
                  })
                }
              >
                Confirm lost
              </Button>
              <Button variant="outline" onClick={() => setLostPrompt(null)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading && <p className="text-sm text-[var(--color-muted-foreground)]">Loading pipeline...</p>}

      <div className="grid gap-4 xl:grid-cols-6">
        {PIPELINE_STAGES.map((stage) => {
          const stageDeals = deals.filter((deal) => deal.stage === stage);
          return (
            <Card key={stage} className="min-h-[420px]">
              <CardHeader>
                <CardTitle className="text-sm">{formatStage(stage)}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {stageDeals.length === 0 && (
                  <p className="text-xs text-[var(--color-muted-foreground)]">No deals</p>
                )}
                {stageDeals.map((deal) => (
                  <div key={deal.id} className="rounded-md border p-3 text-sm">
                    <Link to={`/deals/${deal.id}`} className="font-medium text-[var(--color-primary)]">
                      {deal.title}
                    </Link>
                    <p className="mt-1 text-[var(--color-muted-foreground)]">{deal.client?.full_name}</p>
                    <p className="mt-1">{deal.owner?.full_name ?? 'Unassigned'}</p>
                    <Select
                      value={deal.stage}
                      onValueChange={(value) => handleStageChange(deal.id, deal.stage, value)}
                    >
                      <SelectTrigger className="mt-3 h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PIPELINE_STAGES.map((option) => (
                          <SelectItem key={option} value={option}>
                            {formatStage(option)}
                          </SelectItem>
                        ))}
                        <SelectItem value="won">Won</SelectItem>
                        <SelectItem value="lost">Lost</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
